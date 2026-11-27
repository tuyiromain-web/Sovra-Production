/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Lock, Mail, User, Eye, EyeOff, 
  CheckCircle2, AlertCircle, Loader2, ArrowRight,
  KeyRound, ArrowLeft
} from "lucide-react";
import { UserProfile, UserRole } from "../types";
import { supabase } from "../supabaseClient";

interface AuthPageProps {
  onAuthSuccess: (user: UserProfile) => void;
  initialMode?: "login" | "signup";
}

const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess, initialMode = "login" }) => {
  const [isSignUp, setIsSignUp] = useState(initialMode === "signup");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Password Recovery States (Supabase email reset only)
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");

  // Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("Student");
  const [academicYear, setAcademicYear] = useState("Year 2");
  
  // Feedback States
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Form Fields

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      if (isSignUp) {
        const safeRole: UserRole = role === "Lecturer" ? "Lecturer" : "Student";
        const studentId = safeRole === "Lecturer"
          ? `LEC-${Math.floor(100 + Math.random() * 900)}`
          : `STD-${Math.floor(1000 + Math.random() * 9000)}`;

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              name: name.trim(),
              role: safeRole,
              academicYear: safeRole === "Student" ? academicYear : undefined,
              studentId
            }
          }
        });

        if (error) throw error;
        
        if (data.session) {
          setSuccessMessage("Registration successful! Accessing portal...");
          const userObj: UserProfile = {
            id: data.user!.id,
            name: data.user!.user_metadata?.name || name.trim(),
            email: data.user!.email || cleanEmail,
            role: (data.user!.user_metadata?.role as UserRole) || role,
            studentId: data.user!.user_metadata?.studentId || studentId,
            academicYear: data.user!.user_metadata?.academicYear || academicYear
          };
          setTimeout(() => {
            setLoading(false);
            onAuthSuccess(userObj);
          }, 800);
        } else {
          setSuccessMessage("Account created! If email confirmation is required by your Supabase settings, please check your inbox.");
          setLoading(false);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });

        if (error) throw error;

        setSuccessMessage("Login successful! Accessing portal...");
        
        const userObj: UserProfile = {
          id: data.user.id,
          name: data.user.user_metadata?.name || "User",
          email: data.user.email || cleanEmail,
          role: (data.user.user_metadata?.role as UserRole) || "Student",
          studentId: data.user.user_metadata?.studentId || "",
          academicYear: data.user.user_metadata?.academicYear || ""
        };

        setTimeout(() => {
          setLoading(false);
          onAuthSuccess(userObj);
        }, 800);
      }
    } catch (err: any) {
      console.error("Auth error:", err);
      let msg = err.message || "An error occurred during authentication.";
      
      if (msg.includes("Email not confirmed")) {
        msg = "Email not confirmed. Please check your inbox for the confirmation link, or disable 'Confirm Email' in your Supabase Auth settings.";
      } else if (msg.includes("For security purposes")) {
        msg = "Too many requests. Please wait about 60 seconds before trying again.";
      } else if (msg.includes("Invalid login credentials")) {
        msg = "Invalid email or password";
      }

      setErrorMessage(msg);
      setLoading(false);
    }
  };

  // Send standard Supabase password reset email
  const handleSendRecoveryCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    const cleanEmail = recoveryEmail.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw error;
      setSuccessMessage("If an account exists for that email, a password reset link has been sent.");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to send password reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col items-center justify-center p-4 text-[#F8FAFC]">
      
      {/* Background glass & radiant blue glow effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#0284C7]/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#38BDF8]/15 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-900/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Brand Header with Sovra SVG Logo */}
      <div className="text-center mb-8 animate-fade-in z-10">
        <div className="w-20 h-20 bg-glass border border-sky-400/30 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-2xl glow-blue-sm transition-transform hover:scale-105 duration-300">
          <img src="/sovra-logo.svg" alt="Sovra Logo" className="w-12 h-12 object-contain filter drop-shadow(0 0 8px rgba(56,189,248,0.6))" />
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
          SOV<span className="text-[#38BDF8]">RA</span>
        </h1>
        <p className="text-[#94A3B8] mt-2 text-xs uppercase tracking-widest font-mono font-semibold">
          ACADEMIC NETWORK & RESOURCE WORKSPACE
        </p>
      </div>

      {/* Main Auth Container Card with Glassmorphic Aesthetic */}
      <div className="w-full max-w-md bg-glass border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-fade-in z-10 backdrop-blur-xl">
        
        {/* If user is in Forgot Password recovery mode */}
        {isRecovering ? (
          <div className="p-8 space-y-5 text-left animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0284C7]/15 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8]">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#F8FAFC]">Reset Password</h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    We will email you a secure password reset link
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsRecovering(false);
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
                className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-1 transition-colors cursor-pointer py-1 px-2 rounded-lg hover:bg-white/5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>

            <form onSubmit={handleSendRecoveryCode} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider font-mono">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="user@university.ac.rw"
                    className="w-full pl-10 pr-3 py-2.5 bg-[#0E1626]/80 border border-white/10 text-xs rounded-xl focus:outline-none focus:border-[#38BDF8] transition-all text-[#F8FAFC]"
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="p-3 bg-[#EC407A]/15 border border-[#EC407A]/30 text-[#EC407A] rounded-xl text-xs flex items-start gap-2 animate-fade-in">
                  <AlertCircle className="w-4 h-4 text-[#EC407A] shrink-0 mt-0.5" />
                  <span className="leading-tight">{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div className="p-3 bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] rounded-xl text-xs flex items-center gap-2 animate-fade-in">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span className="font-bold">{successMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full blue-gradient-btn text-white font-bold py-3 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg glow-blue-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <>
                    <span>Send Password Reset Link</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Switch Tab Banner */}
            <div className="flex border-b border-white/8 bg-[#0E1626]/80 text-xs font-bold">
              <button
                onClick={() => {
                  setIsSignUp(false);
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
                className={`flex-1 py-3.5 transition-all cursor-pointer ${
                  !isSignUp 
                    ? "bg-[#0B132B] text-[#38BDF8] border-b-2 border-[#0284C7]" 
                    : "text-[#94A3B8] hover:text-[#F8FAFC]"
                }`}
              >
                Log In
              </button>
              <button
                onClick={() => {
                  setIsSignUp(true);
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
                className={`flex-1 py-3.5 transition-all cursor-pointer ${
                  isSignUp 
                    ? "bg-[#0B132B] text-[#38BDF8] border-b-2 border-[#0284C7]" 
                    : "text-[#94A3B8] hover:text-[#F8FAFC]"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-4 text-left">
              
              {isSignUp && (
                <div className="space-y-1.5 animate-fade-in">
                  <label className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider font-mono">Full Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B]">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Jean Gasana"
                      className="w-full pl-10 pr-3 py-2.5 bg-[#0E1626]/80 border border-white/10 text-xs rounded-xl focus:outline-none focus:border-[#38BDF8] transition-all text-[#F8FAFC]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider font-mono">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@university.ac.rw"
                    className="w-full pl-10 pr-3 py-2.5 bg-[#0E1626]/80 border border-white/10 text-xs rounded-xl focus:outline-none focus:border-[#38BDF8] transition-all text-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider font-mono">Secure Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-[#0E1626]/80 border border-white/10 text-xs rounded-xl focus:outline-none focus:border-[#38BDF8] transition-all text-[#F8FAFC]"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Forgot Password Link under Password */}
                {!isSignUp && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRecovering(true);
                        setRecoveryEmail(email);
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="text-[11px] text-[#94A3B8] hover:text-[#38BDF8] transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>

              {isSignUp && (
                <div className="grid grid-cols-2 gap-3 animate-fade-in">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider font-mono">Status</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2.5 bg-[#0E1626]/80 border border-white/10 text-xs rounded-xl focus:outline-none focus:border-[#38BDF8] transition-all text-[#F8FAFC] cursor-pointer"
                    >
                      <option value="Student">Student</option>
                      <option value="Lecturer">Lecturer</option>
                    </select>
                  </div>
                  
                  {role === "Student" && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider font-mono">Level</label>
                      <select
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        className="w-full px-3 py-2.5 bg-[#0E1626]/80 border border-white/10 text-xs rounded-xl focus:outline-none focus:border-[#38BDF8] transition-all text-[#F8FAFC] cursor-pointer"
                      >
                        <option value="Year 1">Year 1</option>
                        <option value="Year 2">Year 2</option>
                        <option value="Year 3">Year 3</option>
                        <option value="Year 4">Year 4</option>
                        <option value="Year 5">Year 5</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Feedback Messages */}
              {errorMessage && (
                <div className="p-3 bg-[#EC407A]/15 border border-[#EC407A]/30 text-[#EC407A] rounded-xl text-xs flex items-start gap-2 animate-fade-in">
                  <AlertCircle className="w-4 h-4 text-[#EC407A] shrink-0 mt-0.5" />
                  <span className="leading-tight">{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div className="p-3 bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] rounded-xl text-xs flex items-center gap-2 animate-fade-in">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span className="font-bold">{successMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full blue-gradient-btn text-white font-bold py-3 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg glow-blue-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-3"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{isSignUp ? "Sign Up" : "Sign In"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </>
        )}

      </div>
    </div>
  );
};

export default AuthPage;
