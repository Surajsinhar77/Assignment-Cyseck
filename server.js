const http = require("http");
const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const DATA_DIR = path.join(ROOT_DIR, "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const VENDOR_FILES = {
  "/vendor/react.js": path.join(ROOT_DIR, "node_modules", "react", "umd", "react.development.js"),
  "/vendor/react-dom.js": path.join(ROOT_DIR, "node_modules", "react-dom", "umd", "react-dom.development.js"),
};

const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

const defaultStore = {
  employees: [
    {
      id: "emp_aisha",
      name: "Aisha Khan",
      email: "aisha.khan@cyseck.test",
      department: "Engineering",
      title: "Engineering Manager",
      isAdmin: true,
    },
    {
      id: "emp_daniel",
      name: "Daniel Park",
      email: "daniel.park@cyseck.test",
      department: "Platform",
      title: "Senior Backend Engineer",
      isAdmin: false,
    },
    {
      id: "emp_maya",
      name: "Maya Iyer",
      email: "maya.iyer@cyseck.test",
      department: "Design",
      title: "Product Designer",
      isAdmin: false,
    },
    {
      id: "emp_priya",
      name: "Priya Nair",
      email: "priya.nair@cyseck.test",
      department: "Product",
      title: "Product Manager",
      isAdmin: false,
    },
    {
      id: "emp_omar",
      name: "Omar Hassan",
      email: "omar.hassan@cyseck.test",
      department: "Quality",
      title: "QA Engineer",
      isAdmin: false,
    },
    {
      id: "emp_lina",
      name: "Lina Torres",
      email: "lina.torres@cyseck.test",
      department: "Engineering",
      title: "Frontend Engineer",
      isAdmin: false,
    },
  ],
  reviews: [
    {
      id: "rev_daniel_q2",
      title: "Q2 2026 Performance Review",
      cycle: "Q2 2026",
      revieweeId: "emp_daniel",
      dueDate: "2026-05-18",
      status: "Open",
      summary: "Focus on system ownership, delivery consistency, and mentoring impact.",
    },
    {
      id: "rev_maya_q2",
      title: "Q2 2026 Performance Review",
      cycle: "Q2 2026",
      revieweeId: "emp_maya",
      dueDate: "2026-05-22",
      status: "Open",
      summary: "Gather cross-functional feedback on collaboration, UX quality, and initiative.",
    },
    {
      id: "rev_omar_q1",
      title: "Q1 2026 Performance Review",
      cycle: "Q1 2026",
      revieweeId: "emp_omar",
      dueDate: "2026-04-30",
      status: "Closed",
      summary: "Closed review retained to demonstrate submitted feedback history.",
    },
  ],
  assignments: [
    {
      id: "asn_daniel_lina",
      reviewId: "rev_daniel_q2",
      reviewerId: "emp_lina",
      relation: "Peer",
      rating: 4,
      feedback:
        "Daniel is reliable during releases and gives clear context when incidents happen. I would love to see him delegate more implementation details during larger projects.",
      submittedAt: "2026-05-04T09:30:00.000Z",
    },
    {
      id: "asn_daniel_priya",
      reviewId: "rev_daniel_q2",
      reviewerId: "emp_priya",
      relation: "Cross-functional Partner",
      rating: null,
      feedback: "",
      submittedAt: null,
    },
    {
      id: "asn_maya_aisha",
      reviewId: "rev_maya_q2",
      reviewerId: "emp_aisha",
      relation: "Manager",
      rating: 5,
      feedback:
        "Maya consistently raises the product bar and brings structure to ambiguous problems. Her design reviews are thoughtful and well-documented.",
      submittedAt: "2026-05-03T14:10:00.000Z",
    },
    {
      id: "asn_maya_priya",
      reviewId: "rev_maya_q2",
      reviewerId: "emp_priya",
      relation: "Product Partner",
      rating: null,
      feedback: "",
      submittedAt: null,
    },
    {
      id: "asn_omar_daniel",
      reviewId: "rev_omar_q1",
      reviewerId: "emp_daniel",
      relation: "Peer",
      rating: 4,
      feedback:
        "Omar helped us tighten our regression coverage and surfaced flaky tests early. His bug reports are especially actionable.",
      submittedAt: "2026-04-25T11:45:00.000Z",
    },
  ],
};

async function ensureStoreFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch (error) {
    await fs.writeFile(DATA_FILE, JSON.stringify(defaultStore, null, 2));
  }
}

async function readStore() {
  await ensureStoreFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  return JSON.parse(raw);
}

async function writeStore(store) {
  await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2));
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendError(res, statusCode, message) {
  sendJson(res, statusCode, { message });
}

async function sendFile(res, filePath) {
  try {
    const extension = path.extname(filePath).toLowerCase();
    const contentType = CONTENT_TYPES[extension] || "application/octet-stream";
    const fileContents = await fs.readFile(filePath);
    res.writeHead(200, { "Content-Type": contentType });
    res.end(fileContents);
  } catch (error) {
    sendError(res, 404, "File not found.");
  }
}

async function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";

    req.on("data", (chunk) => {
      raw += chunk.toString();
      if (raw.length > 1_000_000) {
        reject(new Error("Request body is too large."));
      }
    });

    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error("Invalid JSON payload."));
      }
    });

    req.on("error", reject);
  });
}

function normalizeText(value) {
  return String(value || "").trim();
}

function employeeSummary(employee) {
  return {
    id: employee.id,
    name: employee.name,
    email: employee.email,
    department: employee.department,
    title: employee.title,
    isAdmin: employee.isAdmin,
  };
}

function enrichReview(store, review) {
  const reviewee = store.employees.find((employee) => employee.id === review.revieweeId);
  return {
    ...review,
    reviewee: reviewee ? employeeSummary(reviewee) : null,
  };
}

function enrichAssignment(store, assignment) {
  const review = store.reviews.find((entry) => entry.id === assignment.reviewId);
  const reviewer = store.employees.find((employee) => employee.id === assignment.reviewerId);
  const reviewee = review ? store.employees.find((employee) => employee.id === review.revieweeId) : null;

  return {
    ...assignment,
    review: review ? enrichReview(store, review) : null,
    reviewer: reviewer ? employeeSummary(reviewer) : null,
    reviewee: reviewee ? employeeSummary(reviewee) : null,
    status: assignment.submittedAt ? "Submitted" : "Pending",
  };
}

function buildDashboard(store) {
  const enrichedAssignments = store.assignments.map((assignment) => enrichAssignment(store, assignment));
  const reviewProgress = store.reviews
    .map((review) => {
      const relatedAssignments = enrichedAssignments.filter((assignment) => assignment.reviewId === review.id);
      const submittedAssignments = relatedAssignments.filter((assignment) => assignment.submittedAt).length;

      return {
        ...enrichReview(store, review),
        totalAssignments: relatedAssignments.length,
        submittedAssignments,
      };
    })
    .sort((left, right) => new Date(left.dueDate) - new Date(right.dueDate));

  const recentFeedback = enrichedAssignments
    .filter((assignment) => assignment.submittedAt)
    .sort((left, right) => new Date(right.submittedAt) - new Date(left.submittedAt))
    .slice(0, 5);

  return {
    totals: {
      employees: store.employees.length,
      openReviews: store.reviews.filter((review) => review.status === "Open").length,
      pendingFeedback: store.assignments.filter((assignment) => !assignment.submittedAt).length,
      submittedFeedback: store.assignments.filter((assignment) => Boolean(assignment.submittedAt)).length,
    },
    reviewProgress,
    recentFeedback,
  };
}

function validateEmployee(store, payload, employeeId) {
  const name = normalizeText(payload.name);
  const email = normalizeText(payload.email).toLowerCase();
  const department = normalizeText(payload.department);
  const title = normalizeText(payload.title);
  const isAdmin = Boolean(payload.isAdmin);

  if (!name || !email || !department || !title) {
    return { error: "Name, email, department, and title are required." };
  }

  const emailConflict = store.employees.find(
    (employee) => employee.email.toLowerCase() === email && employee.id !== employeeId
  );

  if (emailConflict) {
    return { error: "Email must be unique across employees." };
  }

  return {
    value: {
      id: employeeId || `emp_${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      department,
      title,
      isAdmin,
    },
  };
}

function validateReview(store, payload, reviewId) {
  const title = normalizeText(payload.title);
  const cycle = normalizeText(payload.cycle);
  const revieweeId = normalizeText(payload.revieweeId);
  const dueDate = normalizeText(payload.dueDate);
  const summary = normalizeText(payload.summary);
  const status = normalizeText(payload.status) || "Open";

  if (!title || !cycle || !revieweeId || !dueDate) {
    return { error: "Title, cycle, reviewee, and due date are required." };
  }

  if (!store.employees.find((employee) => employee.id === revieweeId)) {
    return { error: "Selected reviewee does not exist." };
  }

  const hasInvalidSelfAssignment = store.assignments.some((assignment) => {
    return assignment.reviewId === reviewId && assignment.reviewerId === revieweeId;
  });

  if (hasInvalidSelfAssignment) {
    return { error: "The selected reviewee is already assigned as a reviewer on this review." };
  }

  return {
    value: {
      id: reviewId || `rev_${crypto.randomUUID().slice(0, 8)}`,
      title,
      cycle,
      revieweeId,
      dueDate,
      status: status === "Closed" ? "Closed" : "Open",
      summary,
    },
  };
}

function validateAssignment(store, payload, assignmentId) {
  const reviewId = normalizeText(payload.reviewId);
  const reviewerId = normalizeText(payload.reviewerId);
  const relation = normalizeText(payload.relation);

  if (!reviewId || !reviewerId || !relation) {
    return { error: "Review, reviewer, and relationship are required." };
  }

  const review = store.reviews.find((entry) => entry.id === reviewId);
  if (!review) {
    return { error: "Selected review does not exist." };
  }

  const reviewer = store.employees.find((employee) => employee.id === reviewerId);
  if (!reviewer) {
    return { error: "Selected reviewer does not exist." };
  }

  if (review.revieweeId === reviewerId) {
    return { error: "An employee cannot review their own performance review." };
  }

  const duplicateAssignment = store.assignments.find(
    (assignment) =>
      assignment.reviewId === reviewId &&
      assignment.reviewerId === reviewerId &&
      assignment.id !== assignmentId
  );

  if (duplicateAssignment) {
    return { error: "That reviewer is already assigned to this review." };
  }

  return {
    value: {
      id: assignmentId || `asn_${crypto.randomUUID().slice(0, 8)}`,
      reviewId,
      reviewerId,
      relation,
      feedback: "",
      rating: null,
      submittedAt: null,
    },
  };
}

function validateFeedback(payload) {
  const feedback = normalizeText(payload.feedback);
  const numericRating = Number(payload.rating);

  if (!feedback) {
    return { error: "Feedback text is required before submission." };
  }

  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return { error: "Rating must be a whole number between 1 and 5." };
  }

  return {
    value: {
      feedback,
      rating: numericRating,
      submittedAt: new Date().toISOString(),
    },
  };
}

function resolveStaticPath(pathname) {
  if (VENDOR_FILES[pathname]) {
    return VENDOR_FILES[pathname];
  }

  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.join(PUBLIC_DIR, requestedPath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    return null;
  }

  return filePath;
}

async function handleEmployees(req, res, store, employeeId) {
  if (req.method === "GET" && !employeeId) {
    sendJson(res, 200, store.employees);
    return;
  }

  if (req.method === "POST" && !employeeId) {
    const payload = await parseBody(req);
    const result = validateEmployee(store, payload);

    if (result.error) {
      sendError(res, 400, result.error);
      return;
    }

    store.employees.push(result.value);
    await writeStore(store);
    sendJson(res, 201, result.value);
    return;
  }

  const index = store.employees.findIndex((employee) => employee.id === employeeId);
  if (index === -1) {
    sendError(res, 404, "Employee not found.");
    return;
  }

  if (req.method === "PUT") {
    const payload = await parseBody(req);
    const result = validateEmployee(store, payload, employeeId);

    if (result.error) {
      sendError(res, 400, result.error);
      return;
    }

    store.employees[index] = result.value;
    await writeStore(store);
    sendJson(res, 200, result.value);
    return;
  }

  if (req.method === "DELETE") {
    const isReviewee = store.reviews.some((review) => review.revieweeId === employeeId);
    const isReviewer = store.assignments.some((assignment) => assignment.reviewerId === employeeId);

    if (isReviewee || isReviewer) {
      sendError(
        res,
        409,
        "This employee is referenced by a review or assignment and cannot be removed yet."
      );
      return;
    }

    store.employees.splice(index, 1);
    await writeStore(store);
    sendJson(res, 200, { success: true });
    return;
  }

  sendError(res, 405, "Method not allowed.");
}

async function handleReviews(req, res, store, reviewId) {
  if (req.method === "GET" && !reviewId) {
    sendJson(res, 200, store.reviews.map((review) => enrichReview(store, review)));
    return;
  }

  if (req.method === "POST" && !reviewId) {
    const payload = await parseBody(req);
    const result = validateReview(store, payload);

    if (result.error) {
      sendError(res, 400, result.error);
      return;
    }

    store.reviews.push(result.value);
    await writeStore(store);
    sendJson(res, 201, enrichReview(store, result.value));
    return;
  }

  const index = store.reviews.findIndex((review) => review.id === reviewId);
  if (index === -1) {
    sendError(res, 404, "Review not found.");
    return;
  }

  if (req.method === "PUT") {
    const payload = await parseBody(req);
    const result = validateReview(store, payload, reviewId);

    if (result.error) {
      sendError(res, 400, result.error);
      return;
    }

    store.reviews[index] = result.value;
    await writeStore(store);
    sendJson(res, 200, enrichReview(store, result.value));
    return;
  }

  sendError(res, 405, "Method not allowed.");
}

async function handleAssignments(req, res, store, assignmentId, action, searchParams) {
  if (req.method === "GET" && !assignmentId) {
    const reviewerId = normalizeText(searchParams.get("reviewerId"));
    const submittedFilter = normalizeText(searchParams.get("submitted"));
    const reviewId = normalizeText(searchParams.get("reviewId"));

    let assignments = store.assignments.map((assignment) => enrichAssignment(store, assignment));

    if (reviewerId) {
      assignments = assignments.filter((assignment) => assignment.reviewerId === reviewerId);
    }

    if (reviewId) {
      assignments = assignments.filter((assignment) => assignment.reviewId === reviewId);
    }

    if (submittedFilter === "true") {
      assignments = assignments.filter((assignment) => Boolean(assignment.submittedAt));
    } else if (submittedFilter === "false") {
      assignments = assignments.filter((assignment) => !assignment.submittedAt);
    }

    assignments.sort((left, right) => new Date(left.review.dueDate) - new Date(right.review.dueDate));
    sendJson(res, 200, assignments);
    return;
  }

  if (req.method === "POST" && !assignmentId) {
    const payload = await parseBody(req);
    const result = validateAssignment(store, payload);

    if (result.error) {
      sendError(res, 400, result.error);
      return;
    }

    store.assignments.push(result.value);
    await writeStore(store);
    sendJson(res, 201, enrichAssignment(store, result.value));
    return;
  }

  const index = store.assignments.findIndex((assignment) => assignment.id === assignmentId);
  if (index === -1) {
    sendError(res, 404, "Assignment not found.");
    return;
  }

  if (req.method === "DELETE" && !action) {
    store.assignments.splice(index, 1);
    await writeStore(store);
    sendJson(res, 200, { success: true });
    return;
  }

  if (req.method === "POST" && action === "feedback") {
    const payload = await parseBody(req);
    const result = validateFeedback(payload);

    if (result.error) {
      sendError(res, 400, result.error);
      return;
    }

    store.assignments[index] = {
      ...store.assignments[index],
      ...result.value,
    };

    await writeStore(store);
    sendJson(res, 200, enrichAssignment(store, store.assignments[index]));
    return;
  }

  sendError(res, 405, "Method not allowed.");
}

async function routeApi(req, res, url) {
  const store = await readStore();
  const pathname = url.pathname;

  if (pathname === "/api/dashboard" && req.method === "GET") {
    sendJson(res, 200, buildDashboard(store));
    return;
  }

  if (pathname === "/api/employees") {
    await handleEmployees(req, res, store);
    return;
  }

  if (pathname.startsWith("/api/employees/")) {
    const employeeId = pathname.split("/")[3];
    await handleEmployees(req, res, store, employeeId);
    return;
  }

  if (pathname === "/api/reviews") {
    await handleReviews(req, res, store);
    return;
  }

  if (pathname.startsWith("/api/reviews/")) {
    const reviewId = pathname.split("/")[3];
    await handleReviews(req, res, store, reviewId);
    return;
  }

  if (pathname === "/api/assignments") {
    await handleAssignments(req, res, store, null, null, url.searchParams);
    return;
  }

  if (pathname.startsWith("/api/assignments/")) {
    const [, , , assignmentId, action] = pathname.split("/");
    await handleAssignments(req, res, store, assignmentId, action, url.searchParams);
    return;
  }

  sendError(res, 404, "API route not found.");
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    await routeApi(req, res, url);
    return;
  }

  const staticPath = resolveStaticPath(url.pathname);
  if (staticPath) {
    try {
      await fs.access(staticPath);
      await sendFile(res, staticPath);
      return;
    } catch (error) {
      if (path.extname(url.pathname)) {
        sendError(res, 404, "File not found.");
        return;
      }
    }
  }

  await sendFile(res, path.join(PUBLIC_DIR, "index.html"));
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error(error);
    sendError(res, 500, error.message || "Unexpected server error.");
  });
});

ensureStoreFile()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`CysecK challenge app running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to initialize data store.", error);
    process.exit(1);
  });
