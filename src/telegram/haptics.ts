import { telegram } from './webapp';

export function hapticSelection(): void {
  telegram()?.HapticFeedback?.selectionChanged();
}

export function hapticSuccess(): void {
  telegram()?.HapticFeedback?.notificationOccurred('success');
}

export function hapticError(): void {
  telegram()?.HapticFeedback?.notificationOccurred('error');
}
