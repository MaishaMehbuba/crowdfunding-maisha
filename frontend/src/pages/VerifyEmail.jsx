import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axiosSecure from "../api/axios";

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState("checking"); // checking | success | error

  useEffect(() => {
    axiosSecure.get(`/auth/verify-email/${token}`)
      .then(() => setStatus("success"))
      .catch(() => setStatus("error"));
  }, [token]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-5 py-16 text-center">
      <div className="max-w-md">
        {status === "checking" && <p className="text-muted">Verifying your email…</p>}
        {status === "success" && (
          <>
            <h1 className="font-display text-2xl font-semibold text-sage">Email verified 🎉</h1>
            <p className="mt-2 text-muted">Your address is confirmed. You're all set.</p>
          </>
        )}
        {status === "error" && (
          <>
            <h1 className="font-display text-2xl font-semibold text-coral">Link invalid or expired</h1>
            <p className="mt-2 text-muted">Please request a new verification email from your dashboard.</p>
          </>
        )}
        <Link to="/dashboard" className="mt-6 inline-block rounded-full bg-forest px-6 py-2.5 text-paper">Go to dashboard</Link>
      </div>
    </div>
  );
};

export default VerifyEmail;
