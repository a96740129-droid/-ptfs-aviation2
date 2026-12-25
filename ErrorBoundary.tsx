import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'حدث خطأ غير متوقع أثناء الاتصال بقاعدة البيانات.';
    if (error.message.includes('Quota exceeded')) {
      readable = 'تم الوصول إلى الحد اليومي المجاني لقاعدة البيانات. يُعاد الضبط تلقائياً غداً.';
    } else if (error.message.includes('insufficient permissions')) {
      readable = 'لا تملك صلاحية لتنفيذ هذه العملية. تأكد من تسجيل الدخول بالحساب الصحيح.';
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f6f8fb] p-6 text-center">
          <div className="clean-card max-w-md rounded-2xl p-8 space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-[#0b1f3a]">
              تعذّر إكمال العملية
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#16345c] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#f0d18a]" aria-hidden="true" />
              <span>إعادة تحميل الصفحة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
