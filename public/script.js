const forms = [...document.querySelectorAll(".auth-form")];
const topAction = document.getElementById("topAction");
const helperText = document.getElementById("helperText");
const toast = document.getElementById("toast");
const ACCOUNT_KEY = "nda_accounts";
const SESSION_KEY = "nda_session";
let signupDraft = null;
let count = 0;

function getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY)) || [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function setError(input, message) {
  input.classList.toggle("invalid", Boolean(message));
  input.setAttribute("aria-invalid", Boolean(message).toString());

  let error = input.parentElement.querySelector(":scope > .field-error");
  if (!error && message) {
    error = document.createElement("p");
    error.className = "field-error";
    input.insertAdjacentElement("afterend", error);
  }
  if (error) error.textContent = message || "";
}

function clearErrors(form) {
  form.querySelectorAll("input").forEach((input) => setError(input, ""));
}

function validateEmail(input) {
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
  setError(input, valid ? "" : "Enter a valid email address.");
  return valid;
}

function showForm(id) {
  forms.forEach((form) => form.classList.toggle("active", form.id === id));
  const activeForm = document.getElementById(id);
  if (activeForm) clearErrors(activeForm);

  if (id === "loginForm") {
    helperText.textContent = "New to NDA?";
    topAction.textContent = "Create account";
  } else if (id === "profileForm") {
    helperText.textContent = "Account details";
    topAction.textContent = "Start over";
  } else if (id === "successView") {
    helperText.textContent = "Account active";
    topAction.textContent = "Sign out";
  } else {
    helperText.textContent = "Already have an account?";
    topAction.textContent = "Sign in";
  }
}

function showSuccess(account, title = "You're ready.") {
  document.getElementById("successTitle").textContent = title;
  document.getElementById("successSubtitle").textContent =
    title === "Welcome back." ? "You are signed in to your NDA account." : "Your account setup is complete.";
  document.getElementById("accountName").textContent =
    `${account.firstName || ""} ${account.lastName || ""}`.trim() || "NDA member";
  document.getElementById("accountEmail").textContent = account.email;
  document.getElementById("accountCompany").textContent =
    `${account.companyName || ""}${account.jobTitle ? ` · ${account.jobTitle}` : ""}`.trim();
  showForm("successView");
}

topAction.addEventListener("click", () => {
  if (document.getElementById("successView").classList.contains("active")) {
    signOut();
    return;
  }

  const loginVisible = document.getElementById("loginForm").classList.contains("active");
  if (document.getElementById("profileForm").classList.contains("active")) {
    showForm("accountForm");
  } else {
    showForm(loginVisible ? "accountForm" : "loginForm");
  }
});

function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
  showToast("Signed out successfully.");
  showForm("loginForm");
  document.getElementById("loginEmail").focus();
}

document.getElementById("signOutButton").addEventListener("click", signOut);

document.querySelectorAll(".eye-button").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target);
    const showing = input.type === "text";
    input.type = showing ? "password" : "text";
    button.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });
});

const passwordInput = document.getElementById("signupPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");

function validatePasswordMatch() {
  if (confirmPasswordInput.value) {
    setError(
      confirmPasswordInput,
      confirmPasswordInput.value === passwordInput.value ? "" : "Passwords do not match.",
    );
  }
}

passwordInput.addEventListener("input", validatePasswordMatch);
confirmPasswordInput.addEventListener("input", validatePasswordMatch);

const ndaPdfUpload = document.getElementById("ndaPdfUpload");
const pdfFileName = document.getElementById("pdfFileName");

document.getElementById("downloadPdfButton").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = "/pdf/download";
  document.body.appendChild(link);
  link.click();
  link.remove();
});

ndaPdfUpload.addEventListener("change", () => {
  const file = ndaPdfUpload.files[0];
  if (!file) {
    pdfFileName.textContent = "Choose a PDF (max 10 MB)";
    return;
  }
  if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && file.type !== "application/pdf")) {
    ndaPdfUpload.value = "";
    pdfFileName.textContent = "Choose a PDF (max 10 MB)";
    showToast("Please upload a PDF file.");
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    ndaPdfUpload.value = "";
    pdfFileName.textContent = "Choose a PDF (max 10 MB)";
    showToast("The PDF must be 10 MB or smaller.");
    return;
  }
  pdfFileName.textContent = file.name;
  showToast("PDF attached.");
});

document.getElementById("accountForm").addEventListener("submit", (event) => {
  
  event.preventDefault();
  
  const email = document.getElementById("signupEmail");
  const emailValid = validateEmail(email);
  const passwordValid = passwordInput.value.length >= 8 && count > 2;
  const passwordsMatch = passwordInput.value === confirmPasswordInput.value;
  setError(passwordInput, "");
  if (!passwordValid || count < 3) showToast("Use a stronger password.");
  setError(confirmPasswordInput, passwordsMatch ? "" : "Enter the same password in both fields.");

  if (!emailValid || !passwordValid || !passwordsMatch) {
    (emailValid ? (passwordValid ? confirmPasswordInput : passwordInput) : email).focus();
    return;
  }

  const normalizedEmail = email.value.trim().toLowerCase();
  if (getAccounts().some((account) => account.email === normalizedEmail)) {
    setError(email, "An account with this email already exists.");
    email.focus();
    return;
  }

  signupDraft = {
    email: normalizedEmail,
    password: passwordInput.value,
    newsletter: document.getElementById("newsletter").checked,
  };

  document.getElementById("profileEmail").value = normalizedEmail;
  passwordInput.value = "";
  confirmPasswordInput.value = "";
  showForm("profileForm");
  document.getElementById("firstName").focus();
});

document.getElementById("profileForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const firstName = document.getElementById("firstName");
  const lastName = document.getElementById("lastName");
  const email = document.getElementById("profileEmail");
  const phone = document.getElementById("phone");
  const companyName = document.getElementById("companyName");
  const jobTitle = document.getElementById("jobTitle");
  const department = document.getElementById("department");
  const memberId = document.getElementById("memberId");
  const firstValid = firstName.value.trim().length > 0;
  const lastValid = lastName.value.trim().length > 0;
  const emailValid = validateEmail(email);
  const phoneValid = phone.value.trim().length >= 7;
  const companyValid = companyName.value.trim().length > 0;
  const titleValid = jobTitle.value.trim().length > 0;
  const departmentValid = department.value.length > 0;
  setError(firstName, firstValid ? "" : "Enter your first name.");
  setError(lastName, lastValid ? "" : "Enter your last name.");
  setError(phone, phoneValid ? "" : "Enter a valid phone number.");
  setError(companyName, companyValid ? "" : "Enter your company name.");
  setError(jobTitle, titleValid ? "" : "Enter your job title.");
  setError(department, departmentValid ? "" : "Select a department.");

  if (!firstValid || !lastValid || !emailValid || !phoneValid || !companyValid || !titleValid || !departmentValid) {
    const firstInvalid = [firstName, lastName, email, phone, companyName, jobTitle, department]
      .find((input) => input.classList.contains("invalid"));
    firstInvalid?.focus();
    return;
  }

  if (!signupDraft) {
    showToast("Your signup session expired. Please start again.");
    showForm("accountForm");
    return;
  }

  const normalizedEmail = email.value.trim().toLowerCase();
  const accounts = getAccounts();
  if (accounts.some((account) => account.email === normalizedEmail)) {
    setError(email, "An account with this email already exists.");
    email.focus();
    return;
  }

  const submitButton = event.submitter;
  submitButton.disabled = true;
  submitButton.textContent = "Creating account...";

  signupDraft.ndaDocumentName = ndaPdfUpload.files[0]?.name || "";

  const account = {
    email: normalizedEmail,
    passwordHash: await hashPassword(signupDraft.password),
    firstName: firstName.value.trim(),
    lastName: lastName.value.trim(),
    phone: phone.value.trim(),
    companyName: companyName.value.trim(),
    jobTitle: jobTitle.value.trim(),
    department: department.value,
    memberId: memberId.value.trim(),
    newsletter: signupDraft.newsletter,
    ndaDocumentName: signupDraft.ndaDocumentName,
  };
  accounts.push(account);
  saveAccounts(accounts);
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalizedEmail));
  signupDraft = null;
  ndaPdfUpload.value = "";
  pdfFileName.textContent = "Choose a PDF (max 10 MB)";

  submitButton.disabled = false;
  submitButton.innerHTML = "Finish setup <span>→</span>";
  showSuccess(account);
  showToast("Account created successfully.");
});

document.getElementById("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("loginEmail");
  const password = document.getElementById("loginPassword");
  const emailValid = validateEmail(email);
  const passwordValid = password.value.length > 0;
  setError(password, passwordValid ? "" : "Enter your password.");

  if (!emailValid || !passwordValid) {
    (emailValid ? password : email).focus();
    return;
  }

  const normalizedEmail = email.value.trim().toLowerCase();
  const account = getAccounts().find((item) => item.email === normalizedEmail);
  if (!account || (await hashPassword(password.value)) !== account.passwordHash) {
    setError(password, "Email or password is incorrect.");
    password.focus();
    return;
  }

  sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalizedEmail));
  showSuccess(account, "Welcome back.");
  showToast("Signed in successfully.");
});

document.querySelector('a[href="#"]:not(.brand)').forEach?.(() => {});
document.querySelectorAll('a[href="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    if (link.textContent.includes("support") || link.textContent.includes("Support")) {
      showToast("Support is available at support@nda.example.");
    } else if (link.textContent.includes("Forgot")) {
      showToast("Password recovery link can be sent from a verified account.");
    } else {
      showToast("This demo page uses local account data.");
    }
  });
});

const existingSession = sessionStorage.getItem(SESSION_KEY);
if (existingSession) {
  try {
    const email = JSON.parse(existingSession);
    const account = getAccounts().find((item) => item.email === email);
    if (account) showSuccess(account);
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

