import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";

const API_BASE_URL = (window.NDA_API_BASE_URL || "http://127.0.0.1:4173").replace(/\/$/, "");

async function apiRequest(url, method = "GET", body) {
  const options = { method, headers: {}, credentials: "include" };
  if (body) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${url}`, options);
  const result = await response.json().catch(() => null);
  if (!result) throw new Error("The server returned an invalid response.");
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function FieldError({ children }) {
  return children ? <p className="field-error">{children}</p> : null;
}

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  inputRef,
  type = "text",
  ...attributes
}) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        {...attributes}
        ref={inputRef}
        id={id}
        name={id}
        type={type}
        value={value}
        className={error ? "invalid" : ""}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldError>{error}</FieldError>
    </>
  );
}

function PasswordField({ id, label, value, onChange, error, inputRef, autoComplete, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      {label && <label htmlFor={id}>{label}</label>}
      <div className="password-field">
        <input
          ref={inputRef}
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          minLength={id === "signupPassword" ? 8 : undefined}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={error ? "invalid" : ""}
          aria-invalid={Boolean(error)}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          className="eye-button"
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((current) => !current)}
        >
          <svg viewBox="0 0 24 24">
            <path d="M2.5 12s3.5-5 9.5-5 9.5 5 9.5 5-3.5 5-9.5 5-9.5-5-9.5-5Z" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        </button>
      </div>
      <FieldError>{error}</FieldError>
    </>
  );
}

function BrandPanel() {
  return (
    <aside className="brand-panel">
      <a className="brand" href="#" aria-label="NDA home">
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 2.2 21 7v10l-9 4.8L3 17V7l9-4.8Z" />
            <path d="m3.7 7.4 8.3 4.5 8.3-4.5M12 12v9.2M7.7 4.9l8.6 4.7v4.8l-4.3 2.4-4.3-2.4V9.6l8.6-4.7" />
          </svg>
        </span>
        <span>NDA</span>
      </a>

      <div className="brand-orb" aria-hidden="true">
        <svg viewBox="0 0 460 420">
          <g fill="none" stroke="#a8c965" strokeWidth="2.2" opacity=".78">
            {Array.from({ length: 18 }, (_, index) => (
              <ellipse
                key={index}
                cx="230"
                cy="210"
                rx="178"
                ry="112"
                transform={`rotate(${index * 22} 230 210)`}
              />
            ))}
          </g>
        </svg>
      </div>

      <div className="brand-copy">
        <h1>Build on<br />common ground.</h1>
        <p>A secure place for connections that matter to building. together.</p>
      </div>
    </aside>
  );
}

function App() {
  const [view, setView] = useState("account");
  const [signup, setSignup] = useState({ email: "", password: "", confirmPassword: "", newsletter: false });
  const [login, setLogin] = useState({ email: "", password: "" });
  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    companyName: "",
    jobTitle: "",
    department: "",
    memberId: "",
  });
  const [signupDraft, setSignupDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");
  const [member, setMember] = useState(null);
  const [successTitle, setSuccessTitle] = useState("You're ready.");
  const [loginAttemptCount, setLoginAttemptCount] = useState(0);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [finishingSetup, setFinishingSetup] = useState(false);
  const [pdfFileName, setPdfFileName] = useState("Choose a PDF (max 10 MB)");
  const firstNameRef = useRef(null);
  const loginEmailRef = useRef(null);
  const signupEmailRef = useRef(null);
  const mountedRef = useRef(false);
  const uploadRef = useRef(null);

  function showToast(message) {
    setToast(message);
  }

  function navigate(nextView) {
    setErrors({});
    setView(nextView);
  }

  function updateSignup(field, value) {
    setSignup((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function updateProfile(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function showSuccess(account, title = "You're ready.") {
    setMember(account);
    setSuccessTitle(title);
    navigate("success");
  }

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }

    if (view === "profile") firstNameRef.current?.focus();
    if (view === "login") loginEmailRef.current?.focus();
    if (view === "account") signupEmailRef.current?.focus();
  }, [view]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;
    apiRequest("/api/session")
      .then(({ member: sessionMember }) => {
        if (active && sessionMember) showSuccess(sessionMember);
      })
      .catch((error) => {
        if (active) showToast(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleTopAction() {
    if (view === "success") {
      handleSignOut();
    } else if (view === "profile") {
      navigate("account");
    } else {
      navigate(view === "login" ? "account" : "login");
    }
  }

  async function handleSignOut() {
    try {
      await apiRequest("/api/logout", "POST");
      showToast("Signed out successfully.");
      navigate("login");
    } catch (error) {
      showToast(error.message);
    }
  }

  async function handleAccountSubmit(event) {
    event.preventDefault();
    const emailValid = isValidEmail(signup.email);
    const passwordValid = signup.password.length >= 8;
    const passwordsMatch = signup.password === signup.confirmPassword;
    const nextErrors = {
      signupEmail: emailValid ? "" : "Enter a valid email address.",
      signupPassword: passwordValid ? "" : "",
      confirmPassword: passwordsMatch ? "" : "Enter the same password in both fields.",
    };
    setErrors(nextErrors);
    if (!passwordValid) showToast("Use a stronger password.");

    if (!emailValid || !passwordValid || !passwordsMatch) {
      if (!emailValid) signupEmailRef.current?.focus();
      return;
    }

    setCreatingAccount(true);
    try {
      await apiRequest("/api/signup-attempt", "POST", { count: loginAttemptCount });
    } catch (error) {
      showToast(error.message);
      return;
    } finally {
      setCreatingAccount(false);
    }

    setSignupDraft({
      password: signup.password,
      newsletter: signup.newsletter,
    });
    setProfile((current) => ({ ...current, email: signup.email.trim().toLowerCase() }));
    setSignup((current) => ({ ...current, password: "", confirmPassword: "" }));
    navigate("profile");
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    const nextErrors = {
      firstName: profile.firstName.trim() ? "" : "Enter your first name.",
      lastName: profile.lastName.trim() ? "" : "Enter your last name.",
      profileEmail: isValidEmail(profile.email) ? "" : "Enter a valid email address.",
      phone: profile.phone.trim().length >= 7 ? "" : "Enter a valid phone number.",
      companyName: profile.companyName.trim() ? "" : "Enter your company name.",
      jobTitle: profile.jobTitle.trim() ? "" : "Enter your job title.",
      department: profile.department ? "" : "Select a department.",
    };
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors).find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    if (!signupDraft) {
      showToast("Your signup session expired. Please start again.");
      navigate("account");
      return;
    }

    setFinishingSetup(true);
    const memberDetails = {
      email: profile.email.trim().toLowerCase(),
      password: signupDraft.password,
      firstName: profile.firstName.trim(),
      lastName: profile.lastName.trim(),
      phone: profile.phone.trim(),
      companyName: profile.companyName.trim(),
      jobTitle: profile.jobTitle.trim(),
      department: profile.department,
      memberId: profile.memberId.trim(),
      newsletter: signupDraft.newsletter,
    };

    try {
      const result = await apiRequest("/api/member-registration", "POST", memberDetails);
      setSignupDraft(null);
      if (uploadRef.current) uploadRef.current.value = "";
      setPdfFileName("Choose a PDF (max 10 MB)");
      showSuccess(result.member);
      showToast("Account created successfully.");
    } catch (error) {
      if (error.message.includes("already exists")) {
        setErrors((current) => ({ ...current, profileEmail: error.message }));
        document.getElementById("profileEmail")?.focus();
      } else {
        showToast(error.message);
      }
    } finally {
      setFinishingSetup(false);
    }
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    const emailValid = isValidEmail(login.email);
    const passwordValid = login.password.length > 0;
    const nextErrors = {
      loginEmail: emailValid ? "" : "Enter a valid email address.",
      loginPassword: passwordValid ? "" : "Enter your password.",
    };
    setErrors(nextErrors);
    if (!emailValid || !passwordValid) {
      if (!emailValid) loginEmailRef.current?.focus();
      return;
    }

    const attemptCount = loginAttemptCount + 1;
    setLoginAttemptCount(attemptCount);
    setSigningIn(true);
    try {
      const result = await apiRequest("/api/login", "POST", {
        email: login.email.trim().toLowerCase(),
        password: login.password,
        count: attemptCount,
      });
      setLogin((current) => ({ ...current, password: "" }));
      showSuccess(result.member, "Welcome back.");
      showToast("Signed in successfully.");
    } catch (error) {
      setErrors((current) => ({ ...current, loginPassword: error.message }));
      document.getElementById("loginPassword")?.focus();
    } finally {
      setSigningIn(false);
    }
  }

  function handlePdfChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
      setPdfFileName("Choose a PDF (max 10 MB)");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && file.type !== "application/pdf")) {
      event.target.value = "";
      setPdfFileName("Choose a PDF (max 10 MB)");
      showToast("Please upload a PDF file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      event.target.value = "";
      setPdfFileName("Choose a PDF (max 10 MB)");
      showToast("The PDF must be 10 MB or smaller.");
      return;
    }
    setPdfFileName(file.name);
    showToast("PDF attached.");
  }

  function handleLocalLink(event) {
    event.preventDefault();
    const text = event.currentTarget.textContent;
    if (text.includes("support") || text.includes("Support")) {
      showToast("Support is available at support@nda.example.");
    } else if (text.includes("Forgot")) {
      showToast("Password recovery link can be sent from a verified account.");
    } else {
      showToast("NDA account services are available from this page.");
    }
  }

  const helperText = view === "login"
    ? "New to NDA?"
    : view === "profile"
      ? "Account details"
      : view === "success"
        ? "Account active"
        : "Already have an account?";
  const topActionText = view === "login"
    ? "Create account"
    : view === "profile"
      ? "Start over"
      : view === "success"
        ? "Sign out"
        : "Sign in";

  return (
    <>
      <main className="shell">
        <BrandPanel />
        <section className="form-panel">
          <header className="topbar">
            <span className="helper-text">{helperText}</span>
            <button className="top-action" type="button" onClick={handleTopAction}>{topActionText}</button>
          </header>

          <div className="form-wrap">
            {view === "account" && (
              <form id="accountForm" className="auth-form active" noValidate onSubmit={handleAccountSubmit}>
                <div className="eyebrow">NDA 01 CIRCLE</div>
                <h2>Create your account</h2>
                <p className="subtitle">Get started with your NDA account.</p>

                <TextField
                  id="signupEmail"
                  label="Personal email"
                  type="email"
                  placeholder="natalia@anymail.com"
                  autoComplete="email"
                  value={signup.email}
                  inputRef={signupEmailRef}
                  error={errors.signupEmail}
                  onChange={(value) => updateSignup("email", value)}
                />
                <PasswordField
                  id="signupPassword"
                  label="Password"
                  placeholder="Create a password"
                  autoComplete="new-password"
                  value={signup.password}
                  error={errors.signupPassword}
                  onChange={(value) => {
                    updateSignup("password", value);
                    if (signup.confirmPassword) {
                      setErrors((current) => ({
                        ...current,
                        confirmPassword: value === signup.confirmPassword ? "" : "Passwords do not match.",
                      }));
                    }
                  }}
                />
                <PasswordField
                  id="confirmPassword"
                  label="Confirm password"
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  value={signup.confirmPassword}
                  error={errors.confirmPassword}
                  onChange={(value) => {
                    updateSignup("confirmPassword", value);
                    if (value) {
                      setErrors((current) => ({
                        ...current,
                        confirmPassword: value === signup.password ? "" : "Passwords do not match.",
                      }));
                    }
                  }}
                />

                <label className="check-row" htmlFor="newsletter">
                  <input
                    type="checkbox"
                    id="newsletter"
                    checked={signup.newsletter}
                    onChange={(event) => updateSignup("newsletter", event.target.checked)}
                  />
                  <span><i>Yes, I'd like NDA Updates.</i></span>
                </label>

                <button className="primary-button" type="submit" id="createAccount" disabled={creatingAccount}>
                  {creatingAccount ? "Creating account..." : <>Create account <span>→</span></>}
                </button>
                <p className="legal">
                  By creating an account, you agree to the <a href="#" onClick={handleLocalLink}>Terms of Service</a> and{" "}
                  <a href="#" onClick={handleLocalLink}>Privacy Policy</a>.
                </p>
              </form>
            )}

            {view === "login" && (
              <form id="loginForm" className="auth-form active" noValidate onSubmit={handleLoginSubmit}>
                <div className="eyebrow">NDA 02 USERS</div>
                <h2>Welcome back</h2>
                <p className="subtitle">Sign in to your NDA account.</p>

                <TextField
                  id="loginEmail"
                  label="Personal email"
                  type="email"
                  placeholder="natalia@anymail.com"
                  autoComplete="email"
                  value={login.email}
                  inputRef={loginEmailRef}
                  error={errors.loginEmail}
                  onChange={(value) => {
                    setLogin((current) => ({ ...current, email: value }));
                    setErrors((current) => ({ ...current, loginEmail: "" }));
                  }}
                />
                <label className="label-row" htmlFor="loginPassword">
                  <span>Password</span>
                  <a href="#" onClick={handleLocalLink}>Forgot password?</a>
                </label>
                <PasswordField
                  id="loginPassword"
                  label=""
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={login.password}
                  error={errors.loginPassword}
                  onChange={(value) => {
                    setLogin((current) => ({ ...current, password: value }));
                    setErrors((current) => ({ ...current, loginPassword: "" }));
                  }}
                />

                <button className="primary-button" type="submit" disabled={signingIn}>
                  {signingIn ? "Signing in..." : <>Sign in <span>→</span></>}
                </button>
              </form>
            )}

            {view === "profile" && (
              <form id="profileForm" className="auth-form active" noValidate onSubmit={handleProfileSubmit}>
                <div className="eyebrow">NDA 03 ABOUT YOU</div>
                <h2>Personal information</h2>
                <p className="subtitle">Add your personal details to finish setting up your account.</p>

                <div className="form-grid">
                  <div className="field">
                    <TextField
                      id="firstName"
                      label="First name"
                      placeholder="John"
                      autoComplete="given-name"
                      value={profile.firstName}
                      inputRef={firstNameRef}
                      error={errors.firstName}
                      onChange={(value) => updateProfile("firstName", value)}
                    />
                  </div>
                  <div className="field">
                    <TextField
                      id="lastName"
                      label="Last name"
                      placeholder="Morgan"
                      autoComplete="family-name"
                      value={profile.lastName}
                      error={errors.lastName}
                      onChange={(value) => updateProfile("lastName", value)}
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <TextField
                      id="profileEmail"
                      label="Personal email"
                      type="email"
                      placeholder="john@example.com"
                      autoComplete="email"
                      value={profile.email}
                      error={errors.profileEmail}
                      onChange={(value) => updateProfile("email", value)}
                    />
                  </div>
                  <div className="field">
                    <TextField
                      id="phone"
                      label="Phone number"
                      type="tel"
                      placeholder="+1 555 000 0000"
                      autoComplete="tel"
                      value={profile.phone}
                      error={errors.phone}
                      onChange={(value) => updateProfile("phone", value)}
                    />
                  </div>
                </div>

                <div className="pdf-section">
                  <div className="pdf-heading">
                    <div>
                      <strong>NDA document</strong>
                      <span>Download the agreement or upload your signed copy.</span>
                    </div>
                    <button
                      className="pdf-download-button"
                      type="button"
                      onClick={() => { window.location.href = `${API_BASE_URL}/pdf/download`; }}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 20h16" />
                      </svg>
                      Download PDF
                    </button>
                  </div>
                  <label className="pdf-upload" htmlFor="ndaPdfUpload">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M5 20h14" />
                    </svg>
                    <span>
                      <strong>Upload signed PDF</strong>
                      <small>{pdfFileName}</small>
                    </span>
                  </label>
                  <input
                    ref={uploadRef}
                    id="ndaPdfUpload"
                    className="pdf-file-input"
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handlePdfChange}
                  />
                </div>

                <div className="form-grid">
                  <div className="field">
                    <TextField
                      id="companyName"
                      label="Company"
                      placeholder="Company name"
                      autoComplete="organization"
                      value={profile.companyName}
                      error={errors.companyName}
                      onChange={(value) => updateProfile("companyName", value)}
                    />
                  </div>
                  <div className="field">
                    <TextField
                      id="jobTitle"
                      label="Job title"
                      placeholder="Member role"
                      autoComplete="organization-title"
                      value={profile.jobTitle}
                      error={errors.jobTitle}
                      onChange={(value) => updateProfile("jobTitle", value)}
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="department">Department</label>
                    <select
                      id="department"
                      name="department"
                      value={profile.department}
                      className={errors.department ? "invalid" : ""}
                      aria-invalid={Boolean(errors.department)}
                      onChange={(event) => updateProfile("department", event.target.value)}
                    >
                      <option value="">Select department</option>
                      <option>Administration</option>
                      <option>Engineering</option>
                      <option>Finance</option>
                      <option>Human Resources</option>
                      <option>Legal</option>
                      <option>Marketing</option>
                      <option>Operations</option>
                      <option>Sales</option>
                      <option>Other</option>
                    </select>
                    <FieldError>{errors.department}</FieldError>
                  </div>
                  <div className="field">
                    <TextField
                      id="memberId"
                      label={<>Member ID <span>(optional)</span></>}
                      placeholder="NDA-00000"
                      value={profile.memberId}
                      onChange={(value) => updateProfile("memberId", value)}
                    />
                  </div>
                </div>

                <button className="primary-button" type="submit" disabled={finishingSetup}>
                  {finishingSetup ? "Finishing setup..." : <>Finish setup <span>→</span></>}
                </button>
              </form>
            )}

            {view === "success" && member && (
              <section className="auth-form success-view active" aria-live="polite">
                <div className="success-icon" aria-hidden="true">✓</div>
                <div className="eyebrow">NDA ACCOUNT</div>
                <h2>{successTitle}</h2>
                <p className="subtitle">
                  {successTitle === "Welcome back."
                    ? "You are signed in to your NDA account."
                    : "Your account setup is complete."}
                </p>
                <div className="account-card">
                  <span>Signed in as</span>
                  <strong>{`${member.firstName || ""} ${member.lastName || ""}`.trim() || "NDA member"}</strong>
                  <small>{member.email}</small>
                  <small>
                    {`${member.companyName || ""}${member.jobTitle ? ` · ${member.jobTitle}` : ""}`.trim()}
                  </small>
                </div>
                <button className="primary-button" type="button" onClick={handleSignOut}>
                  Sign out <span>→</span>
                </button>
              </section>
            )}
          </div>

          <footer>
            <span>© 2026 NDA</span>
            <a href="#" onClick={handleLocalLink}>
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.5 9.5h5v5h-5z" />
              </svg>
              Get support
            </a>
          </footer>
        </section>
      </main>
      <div className={`toast${toast ? " visible" : ""}`} role="alert" aria-live="polite">{toast}</div>
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
