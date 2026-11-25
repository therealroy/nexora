import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Swal from 'sweetalert2'
import 'sweetalert2/dist/sweetalert2.min.css'

// Global SweetAlert interceptor for window.alert throughout the application
if (typeof window !== 'undefined') {
  window.alert = (message?: any) => {
    const msgStr = typeof message === 'object' ? JSON.stringify(message, null, 2) : String(message ?? '');
    const isError = /fail|error|invalid|denied|wrong/i.test(msgStr);
    const isSuccess = /success|saved|created|updated|done/i.test(msgStr);

    Swal.fire({
      title: isError ? 'Error' : isSuccess ? 'Success' : 'Notice',
      html: `<div class="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">${msgStr}</div>`,
      icon: isError ? 'error' : isSuccess ? 'success' : 'info',
      confirmButtonText: 'OK',
      customClass: {
        popup: 'rounded-2xl border border-slate-200/90 shadow-2xl bg-white font-sans text-slate-800 p-6',
        title: 'text-lg font-black text-slate-900 tracking-tight',
        confirmButton: 'rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-500/20 hover:from-blue-500 hover:to-cyan-500 transition-all cursor-pointer border-0 mx-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400',
      },
      buttonsStyling: false,
    });
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
