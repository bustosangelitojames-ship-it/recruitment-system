import ResetPasswordForm from './ResetPasswordForm';

export const metadata = {
  title: 'Reset Password | Navy Reserve Recruitment System',
};

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-12">
      <ResetPasswordForm />
    </main>
  );
}