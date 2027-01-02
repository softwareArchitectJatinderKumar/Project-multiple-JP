import { Injectable } from '@angular/core';

export interface LoginLockoutState {
  failedAttempts: number;
  lockedUntil: number | null;
}

export interface RecordFailureResult {
  isLocked: boolean;
  failedAttempts: number;
  remainingMs: number;
  remainingFormatted: string;
}

@Injectable({
  providedIn: 'root',
})
export class LoginLockoutService {
  readonly maxFailedAttempts = 3; // Lock after more than 3 consecutive failures (on the 4th failure)
  readonly lockoutDurationMs = 30 * 60 * 1000; // 30 minutes
  private readonly storageKey = 'journal_login_lockout';

  getState(): LoginLockoutState {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) {
        return { failedAttempts: 0, lockedUntil: null };
      }

      const parsed = JSON.parse(raw) as Partial<LoginLockoutState>;
      const state: LoginLockoutState = {
        failedAttempts: typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
        lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null,
      };

      // Clear expired lockout automatically
      if (state.lockedUntil && Date.now() >= state.lockedUntil) {
        this.reset();
        return { failedAttempts: 0, lockedUntil: null };
      }

      return state;
    } catch {
      return { failedAttempts: 0, lockedUntil: null };
    }
  }

  isLocked(): boolean {
    const state = this.getState();
    return Boolean(state.lockedUntil && Date.now() < state.lockedUntil);
  }

  getRemainingMs(): number {
    const state = this.getState();
    if (!state.lockedUntil) {
      return 0;
    }
    return Math.max(state.lockedUntil - Date.now(), 0);
  }

  getRemainingFormatted(): string {
    return this.formatDuration(this.getRemainingMs());
  }

  recordFailure(): RecordFailureResult {
    const state = this.getState();

    if (state.lockedUntil && Date.now() < state.lockedUntil) {
      const remainingMs = state.lockedUntil - Date.now();
      return {
        isLocked: true,
        failedAttempts: state.failedAttempts,
        remainingMs,
        remainingFormatted: this.formatDuration(remainingMs),
      };
    }

    const nextAttempts = state.failedAttempts + 1;
    let lockedUntil: number | null = null;

    if (nextAttempts > this.maxFailedAttempts) {
      lockedUntil = Date.now() + this.lockoutDurationMs;
    }

    const nextState: LoginLockoutState = {
      failedAttempts: nextAttempts,
      lockedUntil,
    };

    this.saveState(nextState);

    const remainingMs = lockedUntil ? this.lockoutDurationMs : 0;
    return {
      isLocked: lockedUntil !== null,
      failedAttempts: nextAttempts,
      remainingMs,
      remainingFormatted: this.formatDuration(remainingMs),
    };
  }

  reset(): void {
    try {
      localStorage.removeItem(this.storageKey);
    } catch {
      // Ignore storage errors
    }
  }

  getLockoutMessage(): string {
    const remaining = this.getRemainingFormatted();
    return `Too many failed login attempts. This login page is locked for ${remaining}. Please try again later.`;
  }

  formatDuration(ms: number): string {
    const totalSeconds = Math.max(Math.ceil(ms / 1000), 0);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
  }

  private saveState(state: LoginLockoutState): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }
}

