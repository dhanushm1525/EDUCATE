import { ILiveSessionReservationExpirationService } from "../../application/interfaces/services/ILiveSessionReservationExpirationService";

export interface ReservationExpirationWorkerLogger {
  info(message: string): void;
  error(message: string): void;
}

export interface ReservationExpirationWorkerOptions {
  intervalMs: number;
  batchSize: number;
}

export class LiveSessionReservationExpirationWorker {
  private _timer: ReturnType<typeof setTimeout> | undefined;
  private _activeExecution: Promise<void> | undefined;
  private _started = false;
  private _stopping = false;

  constructor(
    private readonly _expirationService: ILiveSessionReservationExpirationService,
    private readonly _logger: ReservationExpirationWorkerLogger,
    private readonly _options: ReservationExpirationWorkerOptions,
  ) {
    if (
      !Number.isSafeInteger(this._options.intervalMs) ||
      this._options.intervalMs < 1000 ||
      this._options.intervalMs > 2_147_483_647
    ) {
      throw new Error("Invalid expiration worker interval");
    }

    if (
      !Number.isSafeInteger(this._options.batchSize) ||
      this._options.batchSize < 1 ||
      this._options.batchSize > 100
    ) {
      throw new Error("Invalid expiration worker batch size");
    }
  }

  start(): void {
    if (this._started || this._stopping) {
      return;
    }

    this._started = true;
    this._logger.info("Live session reservation expiration worker started");
    this.scheduleNext(0);
  }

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

    this._logger.info("Live session reservation expiration worker stopped");
  }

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
              `Unexpected expiration worker failure: ${error instanceof Error ? error.message : String(error)}`,
            );
          } finally {
            this.finishExecution(execution);
          }
        },
      );
    }, delay);
  }

  private finishExecution(execution: Promise<void>): void {
    if (this._activeExecution !== execution) {
      return;
    }

    this._activeExecution = undefined;

    if (this._started) {
      this.scheduleNext(this._options.intervalMs);
    }
  }

  private async runBatch(): Promise<void> {
    try {
      const result = await this._expirationService.processBatch(this._options.batchSize);

      if (result.scanned > 0) {
        this._logger.info(
          "Live session reservation expiration: " +
            JSON.stringify({
              scanned: result.scanned,
              expired: result.expired,
              skipped: result.skipped,
              failed: result.failed,
            }),
        );
      }

      for (const failure of result.failures) {
        this._logger.error("Reservation expiration failed: " + JSON.stringify(failure));
      }
    } catch (error: unknown) {
      this._logger.error(
        `Unable to process reservation expiration batch: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
