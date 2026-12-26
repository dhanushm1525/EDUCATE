import { StudentWalletRechargeRecoveryService } from "../../application/services/StudentWalletRechargeRecoveryService";

import { IStudentWalletRechargeRepository } from "../../domain/repositories/studentWalletRepositories/IStudentWalletRechargeRepository";

import { ILogger } from "../../application/interfaces/services/ILogger";

// ============================================
// RECOVERY WORKER OPTIONS
// ============================================

export interface StudentWalletRechargeRecoveryWorkerOptions {
  intervalMs: number;

  batchSize: number;

  staleGatewayRequestMs: number;

  leaseDurationMs: number;
}

export class StudentWalletRechargeRecoveryWorker {
  // ============================================
  // RETRY CONFIGURATION
  // ============================================

  private static readonly MIN_RETRY_DELAY_MS =
    60_000;

  private static readonly MAX_RETRY_DELAY_MS =
    30 * 60_000;

  // ============================================
  // WORKER LIFECYCLE STATE
  // ============================================

  private _timer:
    | ReturnType<typeof setTimeout>
    | undefined;

  private _activeExecution:
    | Promise<void>
    | undefined;

  private _started = false;

  private _stopping = false;

  constructor(
    private readonly _rechargeRepository: IStudentWalletRechargeRepository,

    private readonly _recoveryService: Pick<
      StudentWalletRechargeRecoveryService,
      "recover"
    >,

    private readonly _logger: ILogger,

    private readonly _options: StudentWalletRechargeRecoveryWorkerOptions,
  ) {
    this.validateOptions();
  }

  // ============================================
  // START RECOVERY WORKER
  // ============================================

  start(): void {
    if (
      this._started ||
      this._stopping
    ) {
      return;
    }

    this._started = true;

    this._logger.info(
      "Student wallet recharge recovery worker started",
      {
        intervalMs: this._options.intervalMs,

        batchSize: this._options.batchSize,

        staleGatewayRequestMs:
          this._options.staleGatewayRequestMs,

        leaseDurationMs:
          this._options.leaseDurationMs,
      },
    );

    this.scheduleNext(0);
  }

  // ============================================
  // STOP RECOVERY WORKER
  // ============================================

  async stop(): Promise<void> {
    this._stopping = true;

    this._started = false;

    if (this._timer !== undefined) {
      clearTimeout(this._timer);

      this._timer = undefined;
    }

    try {
      if (this._activeExecution) {
        await this._activeExecution;
      }
    } finally {
      this._stopping = false;
    }

    this._logger.info(
      "Student wallet recharge recovery worker stopped",
    );
  }

  // ============================================
  // SCHEDULE NEXT EXECUTION
  // ============================================

  private scheduleNext(delay: number): void {
    if (!this._started) {
      return;
    }

    this._timer = setTimeout(() => {
      this._timer = undefined;

      if (!this._started) {
        return;
      }

      const execution = this.runBatch();

      this._activeExecution = execution;

      void execution.then(
        () => {
          this.finishExecution(execution);
        },

        (error: unknown) => {
          try {
            this._logger.error(
              "Unexpected student wallet recharge recovery worker failure",
              {
                message:
                  error instanceof Error
                    ? error.message
                    : "Unknown worker error",
              },
            );
          } finally {
            this.finishExecution(execution);
          }
        },
      );
    }, delay);
  }

  // ============================================
  // COMPLETE CURRENT EXECUTION
  // ============================================

  private finishExecution(
    execution: Promise<void>,
  ): void {
    if (
      this._activeExecution !== execution
    ) {
      return;
    }

    this._activeExecution = undefined;

    if (this._started) {
      this.scheduleNext(
        this._options.intervalMs,
      );
    }
  }

  // ============================================
  // PROCESS RECOVERY BATCH
  // ============================================

  private async runBatch(): Promise<void> {
    try {
      const now = new Date();

      const staleBefore = new Date(
        now.getTime() -
          this._options.staleGatewayRequestMs,
      );

      // ============================================
      // FETCH ELIGIBLE RECHARGE RECORDS
      // ============================================

      const recharges =
        await this._rechargeRepository.findRecoverableRecharges(
          staleBefore,

          now,

          this._options.batchSize,
        );

      if (recharges.length === 0) {
        return;
      }

      let recovered = 0;

      let rescheduled = 0;

      let skipped = 0;

      let failed = 0;

      // ============================================
      // PROCESS RECHARGES SEQUENTIALLY
      // ============================================

      for (const recharge of recharges) {
        if (!this._started) {
          break;
        }

        if (!recharge.rechargeId) {
          failed++;

          this._logger.error(
            "Recharge recovery candidate is missing its ID",
          );

          continue;
        }

        const rechargeId = recharge.rechargeId;

        let attemptCount: number | undefined;

        try {
          // ============================================
          // ATOMICALLY CLAIM RECOVERY ATTEMPT
          // ============================================

          const claimNow = new Date();

          const claimStaleBefore = new Date(
            claimNow.getTime() -
              this._options.staleGatewayRequestMs,
          );

          const leaseUntil = new Date(
            claimNow.getTime() +
              this._options.leaseDurationMs,
          );

          const claimedRecharge =
            await this._rechargeRepository.claimRecoveryAttempt({
              rechargeId,

              staleBefore: claimStaleBefore,

              now: claimNow,

              leaseUntil,
            });

          if (!claimedRecharge) {
            skipped++;

            continue;
          }

          attemptCount =
            claimedRecharge.recoveryAttemptCount;

          if (
            attemptCount === undefined ||
            !Number.isSafeInteger(attemptCount) ||
            attemptCount < 1
          ) {
            throw new Error(
              "Invalid claimed recovery attempt count",
            );
          }

          // ============================================
          // EXECUTE RECHARGE RECOVERY
          // ============================================

          const result =
            await this._recoveryService.recover(
              rechargeId,
            );

          // ============================================
          // HANDLE SUCCESSFUL RECOVERY
          // ============================================

          if (result === "credited") {
            recovered++;

            this._logger.info(
              "Student wallet recharge recovered successfully",
              {
                rechargeId,

                recoveryAttemptCount: attemptCount,
              },
            );

            continue;
          }

          // ============================================
          // SKIP COMPLETED OR INELIGIBLE RECHARGE
          // ============================================

          if (
            result === "already_credited" ||
            result === "not_eligible"
          ) {
            skipped++;

            continue;
          }

          // ============================================
          // SCHEDULE UNRESOLVED RECHARGE
          // ============================================

          const scheduled =
            await this.scheduleRetry(
              rechargeId,

              attemptCount,
            );

          if (scheduled) {
            rescheduled++;
          } else {
            skipped++;
          }

          // ============================================
          // LOG REPEATED UNRESOLVED GATEWAY ORDERS
          // ============================================

          if (
            result === "order_unresolved" &&
            this.shouldEscalate(attemptCount)
          ) {
            this._logger.warn(
              "Student wallet recharge requires administrative investigation",
              {
                rechargeId,

                recoveryAttemptCount: attemptCount,
              },
            );
          }
        } catch (error: unknown) {
          failed++;

          this._logger.error(
            "Student wallet recharge recovery attempt failed",
            {
              rechargeId,

              recoveryAttemptCount: attemptCount,

              message:
                error instanceof Error
                  ? error.message
                  : "Unknown recovery error",
            },
          );

          // ============================================
          // RETRY FAILED RECOVERY SAFELY
          // ============================================

          if (
            attemptCount !== undefined &&
            Number.isSafeInteger(attemptCount) &&
            attemptCount > 0
          ) {
            try {
              const scheduled =
                await this.scheduleRetry(
                  rechargeId,

                  attemptCount,
                );

              if (scheduled) {
                rescheduled++;
              }

              if (
                this.shouldEscalate(attemptCount)
              ) {
                this._logger.warn(
                  "Repeated recharge recovery failures require administrative investigation",
                  {
                    rechargeId,

                    recoveryAttemptCount:
                      attemptCount,
                  },
                );
              }
            } catch (retryError: unknown) {
              // If scheduling fails, the existing
              // recovery lease will eventually expire.

              this._logger.error(
                "Unable to schedule recharge recovery retry",
                {
                  rechargeId,

                  message:
                    retryError instanceof Error
                      ? retryError.message
                      : "Unknown retry scheduling error",
                },
              );
            }
          }
        }
      }

      // ============================================
      // LOG BATCH RESULT
      // ============================================

      this._logger.info(
        "Student wallet recharge recovery batch completed",
        {
          scanned: recharges.length,

          recovered,

          rescheduled,

          skipped,

          failed,
        },
      );
    } catch (error: unknown) {
      this._logger.error(
        "Unable to process student wallet recharge recovery batch",
        {
          message:
            error instanceof Error
              ? error.message
              : "Unknown recovery batch error",
        },
      );
    }
  }

  // ============================================
  // SCHEDULE NEXT RECOVERY RETRY
  // ============================================

  private async scheduleRetry(
    rechargeId: string,

    attemptCount: number,
  ): Promise<boolean> {
    const delay =
      this.calculateRetryDelay(attemptCount);

    const retryAfter = new Date(
      Date.now() + delay,
    );

    return this._rechargeRepository.scheduleNextRecoveryAttempt({
      rechargeId,

      recoveryAttemptCount: attemptCount,

      retryAfter,
    });
  }

  // ============================================
  // CALCULATE EXPONENTIAL BACKOFF
  // ============================================

  private calculateRetryDelay(
    attemptCount: number,
  ): number {
    const exponent = Math.min(
      Math.max(attemptCount - 1, 0),

      10,
    );

    const calculatedDelay =
      StudentWalletRechargeRecoveryWorker.MIN_RETRY_DELAY_MS *
      Math.pow(2, exponent);

    return Math.min(
      calculatedDelay,

      StudentWalletRechargeRecoveryWorker.MAX_RETRY_DELAY_MS,
    );
  }

  // ============================================
  // DETERMINE ADMINISTRATIVE ESCALATION
  // ============================================

  private shouldEscalate(
    attemptCount: number,
  ): boolean {
    return (
      attemptCount === 5 ||
      attemptCount % 10 === 0
    );
  }

  // ============================================
  // VALIDATE WORKER CONFIGURATION
  // ============================================

  private validateOptions(): void {
    if (
      !Number.isSafeInteger(
        this._options.intervalMs,
      ) ||
      this._options.intervalMs < 1000 ||
      this._options.intervalMs > 2_147_483_647
    ) {
      throw new Error(
        "Invalid recharge recovery worker interval",
      );
    }

    if (
      !Number.isSafeInteger(
        this._options.batchSize,
      ) ||
      this._options.batchSize < 1 ||
      this._options.batchSize > 100
    ) {
      throw new Error(
        "Invalid recharge recovery worker batch size",
      );
    }

    if (
      !Number.isSafeInteger(
        this._options.staleGatewayRequestMs,
      ) ||
      this._options.staleGatewayRequestMs < 1000 ||
      this._options.staleGatewayRequestMs >
        86_400_000
    ) {
      throw new Error(
        "Invalid recharge recovery stale threshold",
      );
    }

    if (
      !Number.isSafeInteger(
        this._options.leaseDurationMs,
      ) ||
      this._options.leaseDurationMs < 1000 ||
      this._options.leaseDurationMs >
        86_400_000
    ) {
      throw new Error(
        "Invalid recharge recovery lease duration",
      );
    }
  }
}