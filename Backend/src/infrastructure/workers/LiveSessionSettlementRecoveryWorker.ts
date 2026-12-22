import { LiveSessionSettlementRecoveryService } from "../../application/services/LiveSessionSettlementRecoveryService";

import { ILogger } from "../../application/interfaces/services/ILogger";

export interface LiveSessionSettlementRecoveryWorkerOptions {
    intervalMs: number;

    batchSize: number;
}

export class LiveSessionSettlementRecoveryWorker {
    private _timer: ReturnType<typeof setTimeout> | undefined;

    private _activeExecution: Promise<void> | undefined;

    private _started = false;

    private _stopping = false;

    constructor(
        private readonly _recoveryService: Pick<
            LiveSessionSettlementRecoveryService,
            "processBatch"
        >,

        private readonly _logger: ILogger,

        private readonly _options: LiveSessionSettlementRecoveryWorkerOptions,
    ) {
        this.validateOptions();
    }

    start(): void {
        if (this._started || this._stopping) {
            return;
        }

        this._started = true;

        this._logger.info(
            "Live session settlement recovery worker started",
            {
                intervalMs: this._options.intervalMs,

                batchSize: this._options.batchSize,
            },
        );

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

        this._logger.info(
            "Live session settlement recovery worker stopped",
        );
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
                            "Unexpected live session settlement recovery worker failure",
                            {
                                message:
                                    error instanceof Error
                                        ? error.message
                                        : String(error),
                            },
                        );
                    } finally {
                        this.finishExecution(execution);
                    }
                },
            );
        }, delay);
    }

    private finishExecution(
        execution: Promise<void>,
    ): void {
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
            const result =
                await this._recoveryService.processBatch(
                    this._options.batchSize,
                );

            if (result.scanned > 0) {
                this._logger.info(
                    "Live session settlement recovery batch completed",
                    {
                        scanned: result.scanned,

                        settled: result.settled,

                        rescheduled: result.rescheduled,

                        reviewRequired: result.reviewRequired,

                        skipped: result.skipped,

                        failed: result.failed,
                    },
                );
            }
        } catch (error: unknown) {
            this._logger.error(
                "Unable to process live session settlement recovery batch",
                {
                    message:
                        error instanceof Error
                            ? error.message
                            : String(error),
                },
            );
        }
    }

    private validateOptions(): void {
        if (
            !Number.isSafeInteger(this._options.intervalMs) ||
            this._options.intervalMs < 1000 ||
            this._options.intervalMs > 2_147_483_647
        ) {
            throw new Error(
                "Invalid settlement recovery worker interval",
            );
        }

        if (
            !Number.isSafeInteger(this._options.batchSize) ||
            this._options.batchSize < 1 ||
            this._options.batchSize > 100
        ) {
            throw new Error(
                "Invalid settlement recovery worker batch size",
            );
        }
    }
}