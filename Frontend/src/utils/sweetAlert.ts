import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

// Base customized SweetAlert instance styled for NEXORA AI
export const swalCustom = Swal.mixin({
  customClass: {
    popup: 'rounded-2xl border border-slate-200/90 shadow-2xl bg-white font-sans text-slate-800 p-6',
    title: 'text-lg font-black text-slate-900 tracking-tight',
    htmlContainer: 'text-xs sm:text-sm text-slate-600 font-medium leading-relaxed mt-2',
    confirmButton: 'rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-500/20 hover:from-blue-500 hover:to-cyan-500 transition-all cursor-pointer border-0 mx-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400',
    cancelButton: 'rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer border-0 mx-1.5 focus:outline-none focus:ring-2 focus:ring-slate-300',
    denyButton: 'rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-5 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer border-0 mx-1.5 focus:outline-none focus:ring-2 focus:ring-rose-400',
    actions: 'mt-5 gap-2',
  },
  buttonsStyling: false,
});

/**
 * Show a success alert dialog
 */
export const showSuccessAlert = async (title: string, message?: string) => {
  return await swalCustom.fire({
    icon: 'success',
    title,
    html: message,
    confirmButtonText: 'Great, thanks!',
    timer: 3500,
    timerProgressBar: true,
  });
};

/**
 * Show an error alert dialog
 */
export const showErrorAlert = async (title: string, message?: string) => {
  return await swalCustom.fire({
    icon: 'error',
    title,
    html: message || 'An unexpected error occurred. Please try again.',
    confirmButtonText: 'Understood',
  });
};

/**
 * Show an informational alert dialog
 */
export const showInfoAlert = async (title: string, message?: string) => {
  return await swalCustom.fire({
    icon: 'info',
    title,
    html: message,
    confirmButtonText: 'Got it',
  });
};

/**
 * Show a warning alert dialog
 */
export const showWarningAlert = async (title: string, message?: string) => {
  return await swalCustom.fire({
    icon: 'warning',
    title,
    html: message,
    confirmButtonText: 'Acknowledge',
  });
};

/**
 * Show a confirmation modal dialog.
 * Resolves to true if user clicks Confirm, false otherwise.
 */
export const showConfirmDialog = async (
  title: string,
  message?: string,
  confirmButtonText = 'Yes, Proceed',
  cancelButtonText = 'Cancel'
): Promise<boolean> => {
  const result = await swalCustom.fire({
    icon: 'question',
    title,
    html: message,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
  });
  return result.isConfirmed;
};

/**
 * Show a destructive deletion confirmation dialog.
 * Styled specifically with warning colors for safety.
 */
export const showDeleteConfirm = async (
  itemTitle = 'this item',
  warningMessage = 'This action cannot be undone.'
): Promise<boolean> => {
  const result = await Swal.fire({
    icon: 'warning',
    title: 'Are you sure?',
    html: `<p class="text-slate-600 text-xs sm:text-sm font-medium">Do you want to permanently delete <strong>${itemTitle}</strong>?</p><p class="text-rose-500 text-xs font-semibold mt-1">${warningMessage}</p>`,
    showCancelButton: true,
    confirmButtonText: 'Yes, Delete',
    cancelButtonText: 'Cancel',
    reverseButtons: true,
    customClass: {
      popup: 'rounded-2xl border border-slate-200/90 shadow-2xl bg-white font-sans text-slate-800 p-6',
      title: 'text-lg font-black text-slate-900 tracking-tight',
      confirmButton: 'rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-md shadow-rose-600/20 transition-all cursor-pointer border-0 mx-1.5 focus:outline-none focus:ring-2 focus:ring-rose-400',
      cancelButton: 'rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer border-0 mx-1.5 focus:outline-none focus:ring-2 focus:ring-slate-300',
      actions: 'mt-5 gap-2',
    },
    buttonsStyling: false,
  });
  return result.isConfirmed;
};

/**
 * Lightweight top-right floating toast
 */
export const showToast = (title: string, icon: 'success' | 'error' | 'warning' | 'info' = 'success') => {
  const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2800,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.onmouseenter = Swal.stopTimer;
      toast.onmouseleave = Swal.resumeTimer;
    },
    customClass: {
      popup: 'rounded-xl border border-slate-200 shadow-lg text-xs font-semibold px-4 py-2.5 bg-white text-slate-900',
    },
  });

  Toast.fire({
    icon,
    title,
  });
};

export default swalCustom;

