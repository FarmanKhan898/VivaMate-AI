import { saveUserSession } from "../utils/storage";

const MOCK_USERS_KEY = "vivaMateUsers";
const DEMO_ACCOUNT = {
  id: "demo-user",
  name: "Demo Student",
  email: "demo@vivamate.ai",
  password: "DemoPass123",
  university: "University of Management and Technology",
  program: "Computer Science",
  semester: "6th Semester",
};

function getUsers() {
  try {
    const rawUsers = JSON.parse(localStorage.getItem(MOCK_USERS_KEY) || "[]");
    return Array.isArray(rawUsers) ? rawUsers : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
}

export async function loginUser(credentials) {
  await new Promise((resolve) => setTimeout(resolve, 600));

  const users = getUsers();
  const normalizedEmail = credentials.email?.trim().toLowerCase();
  const normalizedPassword = credentials.password || "";

  const user =
    normalizedEmail === DEMO_ACCOUNT.email.toLowerCase() &&
    normalizedPassword === DEMO_ACCOUNT.password
      ? DEMO_ACCOUNT
      : users.find(
          (entry) =>
            entry.email?.trim().toLowerCase() === normalizedEmail &&
            entry.password === normalizedPassword
        );

  if (!user) {
    throw new Error("Invalid email or password. Please try again.");
  }

  const { password: _password, ...safeUser } = user;
  const token = `vm_${Date.now()}_${Math.random().toString(36).slice(2)}`;

  const session = saveUserSession({ token, user: safeUser });
  return { ...session, user: safeUser };
}

export async function signupUser(payload) {
  await new Promise((resolve) => setTimeout(resolve, 700));

  const users = getUsers();

  if (users.find((entry) => entry.email === payload.email)) {
    throw new Error("An account with this email already exists.");
  }

  const newUser = {
    id: `user_${Date.now()}`,
    name: payload.name,
    email: payload.email,
    password: payload.password,
    university: "",
    program: "",
    semester: "1st Semester",
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, newUser]);

  const { password: _password, ...safeUser } = newUser;
  const token = `vm_${Date.now()}_${Math.random().toString(36).slice(2)}`;

  const session = saveUserSession({ token, user: safeUser });
  return { ...session, user: safeUser };
}
