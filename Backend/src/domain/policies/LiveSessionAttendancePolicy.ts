interface AttendanceTimeInterval {
  joinedAt: Date;
  leftAt?: Date;
}

export class LiveSessionAttendancePolicy {
  static calculateIntervalDuration(
    joinedAt: Date,
    leftAt: Date,
  ): number {
    const start = joinedAt.getTime();
    const end = leftAt.getTime();

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end < start
    ) {
      throw new Error("Invalid attendance interval");
    }

    return Math.floor((end - start) / 1000);
  }

  static calculateTotalDuration(
    intervals: AttendanceTimeInterval[],
  ): number {
    const closedIntervals = intervals.flatMap((interval) => {
      if (!interval.leftAt) {
        return [];
      }

      this.calculateIntervalDuration(
        interval.joinedAt,
        interval.leftAt,
      );

      return [
        {
          start: interval.joinedAt.getTime(),
          end: interval.leftAt.getTime(),
        },
      ];
    });

    closedIntervals.sort((first, second) => first.start - second.start);

    if (closedIntervals.length === 0) {
      return 0;
    }

    let totalMilliseconds = 0;

    let currentStart = closedIntervals[0].start;
    let currentEnd = closedIntervals[0].end;

    for (const interval of closedIntervals.slice(1)) {
      if (interval.start <= currentEnd) {
        currentEnd = Math.max(currentEnd, interval.end);
      } else {
        totalMilliseconds += currentEnd - currentStart;

        currentStart = interval.start;
        currentEnd = interval.end;
      }
    }

    totalMilliseconds += currentEnd - currentStart;

    return Math.floor(totalMilliseconds / 1000);
  }
}