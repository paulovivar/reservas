export const ErrorMessage = ({ message }: { message: string | null }) =>
  message && (
    <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-800">
      {message}
    </p>
  );
