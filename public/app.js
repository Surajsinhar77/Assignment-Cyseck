const { useEffect, useMemo, useState } = React;
const h = React.createElement;
const Fragment = React.Fragment;

const NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    copy: "Review activity, completion rates, and recent submissions.",
  },
  {
    id: "employees",
    label: "Employees",
    copy: "Add, edit, and review employee records.",
  },
  {
    id: "reviews",
    label: "Performance Reviews",
    copy: "Create and update review cycles and reviewees.",
  },
  {
    id: "assignments",
    label: "Assignments",
    copy: "Assign reviewers to each employee review.",
  },
  {
    id: "feedback",
    label: "Employee Feedback",
    copy: "See pending feedback requests and submit responses.",
  },
];

const RELATION_OPTIONS = [
  "Manager",
  "Peer",
  "Direct Report",
  "Cross-functional Partner",
  "Product Partner",
];

function cx(...values) {
  return values.filter(Boolean).join(" ");
}

function formatDate(value) {
  if (!value) {
    return "No date";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) {
    return "Not submitted yet";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function toRouteHash(routeId) {
  return `#/${routeId}`;
}

function readRoute() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  return NAV_ITEMS.some((item) => item.id === raw) ? raw : "dashboard";
}

function useHashRoute() {
  const [route, setRoute] = useState(readRoute());

  useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = toRouteHash("dashboard");
    }

    const sync = () => setRoute(readRoute());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const navigate = (nextRoute) => {
    window.location.hash = toRouteHash(nextRoute);
  };

  return [route, navigate];
}

async function apiRequest(url, options = {}) {
  const config = {
    method: options.method || "GET",
    headers: {
      ...(options.headers || {}),
    },
  };

  if (options.body !== undefined) {
    config.headers["Content-Type"] = "application/json";
    config.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, config);
  const raw = await response.text();
  const data = raw ? JSON.parse(raw) : null;

  if (!response.ok) {
    throw new Error((data && data.message) || "Request failed.");
  }

  return data;
}

const api = {
  getDashboard: () => apiRequest("/api/dashboard"),
  getEmployees: () => apiRequest("/api/employees"),
  createEmployee: (payload) => apiRequest("/api/employees", { method: "POST", body: payload }),
  updateEmployee: (employeeId, payload) =>
    apiRequest(`/api/employees/${employeeId}`, { method: "PUT", body: payload }),
  deleteEmployee: (employeeId) => apiRequest(`/api/employees/${employeeId}`, { method: "DELETE" }),
  getReviews: () => apiRequest("/api/reviews"),
  createReview: (payload) => apiRequest("/api/reviews", { method: "POST", body: payload }),
  updateReview: (reviewId, payload) => apiRequest(`/api/reviews/${reviewId}`, { method: "PUT", body: payload }),
  getAssignments: (params) => {
    const search = new URLSearchParams(params || {});
    const suffix = search.toString() ? `?${search.toString()}` : "";
    return apiRequest(`/api/assignments${suffix}`);
  },
  createAssignment: (payload) => apiRequest("/api/assignments", { method: "POST", body: payload }),
  deleteAssignment: (assignmentId) => apiRequest(`/api/assignments/${assignmentId}`, { method: "DELETE" }),
  submitFeedback: (assignmentId, payload) =>
    apiRequest(`/api/assignments/${assignmentId}/feedback`, { method: "POST", body: payload }),
};

function Badge({ tone, children }) {
  return h("span", { className: cx("badge", tone) }, children);
}

function Panel({ title, copy, actions, children }) {
  return h(
    "section",
    { className: "panel" },
    h(
      "div",
      { className: "panel-header" },
      h(
        "div",
        null,
        h("h2", { className: "panel-title" }, title),
        copy ? h("p", { className: "panel-copy" }, copy) : null
      ),
      actions ? h("div", { className: "panel-actions" }, actions) : null
    ),
    children
  );
}

function EmptyState({ message }) {
  return h("div", { className: "empty-state" }, message);
}

function Field({ label, helper, full, children }) {
  return h(
    "div",
    { className: cx("field", full && "full") },
    h("label", null, label),
    children,
    helper ? h("div", { className: "helper" }, helper) : null
  );
}

function Notice({ notice, onDismiss }) {
  if (!notice) {
    return null;
  }

  return h(
    "div",
    { className: cx("notice", notice.type) },
    h("span", null, notice.message),
    h(
      "button",
      {
        type: "button",
        onClick: onDismiss,
        "aria-label": "Dismiss notification",
      },
      "Dismiss"
    )
  );
}

function StatCard({ label, value, caption }) {
  return h(
    "div",
    { className: "stat-card" },
    h("div", { className: "stat-label" }, label),
    h("div", { className: "stat-value" }, value),
    h("div", { className: "stat-caption" }, caption)
  );
}

function Sidebar({ route, onNavigate }) {
  return h(
    "aside",
    { className: "sidebar" },
    h(
      "div",
      { className: "brand-block" },
      h("div", { className: "brand-mark" }, "C"),
      h("div", { className: "brand-title" }, "CysecK Review Hub"),
      h(
        "div",
        { className: "brand-copy" },
        "A lightweight internal tool for review setup, reviewer assignments, and employee feedback collection."
      )
    ),
    h(
      "div",
      { className: "nav-list" },
      NAV_ITEMS.map((item) =>
        h(
          "button",
          {
            key: item.id,
            type: "button",
            className: cx("nav-button", route === item.id && "active"),
            onClick: () => onNavigate(item.id),
          },
          h("span", { className: "nav-label" }, item.label),
          h("span", { className: "nav-copy" }, item.copy)
        )
      )
    ),
    h(
      "div",
      { className: "sidebar-note" },
      "Assumption: authentication is out of scope for this challenge, so the employee page uses a switcher to simulate who is currently submitting feedback."
    )
  );
}

function DashboardPage({ dashboard }) {
  const totals = dashboard.totals;

  return h(
    Fragment,
    null,
    h(
      "div",
      { className: "stats-grid" },
      h(StatCard, {
        label: "Employees",
        value: totals.employees,
        caption: "Profiles available for review setup.",
      }),
      h(StatCard, {
        label: "Open Reviews",
        value: totals.openReviews,
        caption: "Reviews currently collecting or awaiting feedback.",
      }),
      h(StatCard, {
        label: "Pending Feedback",
        value: totals.pendingFeedback,
        caption: "Assignments that still need a reviewer response.",
      }),
      h(StatCard, {
        label: "Submitted Feedback",
        value: totals.submittedFeedback,
        caption: "Feedback already captured in the current data set.",
      })
    ),
    h(
      "div",
      { className: "two-column" },
      h(
        Panel,
        {
          title: "Review Progress",
          copy: "A quick look at how each review is moving toward completion.",
        },
        dashboard.reviewProgress.length
          ? h(
              "div",
              { className: "table-wrap" },
              h(
                "table",
                { className: "data-table" },
                h(
                  "thead",
                  null,
                  h(
                    "tr",
                    null,
                    h("th", null, "Review"),
                    h("th", null, "Reviewee"),
                    h("th", null, "Due"),
                    h("th", null, "Status"),
                    h("th", null, "Completion")
                  )
                ),
                h(
                  "tbody",
                  null,
                  dashboard.reviewProgress.map((review) =>
                    h(
                      "tr",
                      { key: review.id },
                      h(
                        "td",
                        null,
                        h("div", { className: "stack" }, h("strong", null, review.title), h("span", { className: "muted" }, review.cycle))
                      ),
                      h("td", null, review.reviewee ? review.reviewee.name : "Unknown"),
                      h("td", null, formatDate(review.dueDate)),
                      h(
                        "td",
                        null,
                        h(Badge, { tone: review.status === "Open" ? "warning" : "success" }, review.status)
                      ),
                      h("td", null, `${review.submittedAssignments}/${review.totalAssignments} submitted`)
                    )
                  )
                )
              )
            )
          : h(EmptyState, { message: "No performance reviews are available yet." })
      ),
      h(
        Panel,
        {
          title: "Recent Feedback",
          copy: "Latest submitted feedback across all employee reviews.",
        },
        dashboard.recentFeedback.length
          ? h(
              "div",
              { className: "table-wrap" },
              h(
                "table",
                { className: "data-table" },
                h(
                  "thead",
                  null,
                  h(
                    "tr",
                    null,
                    h("th", null, "Reviewer"),
                    h("th", null, "For"),
                    h("th", null, "Review"),
                    h("th", null, "Rating"),
                    h("th", null, "Submitted")
                  )
                ),
                h(
                  "tbody",
                  null,
                  dashboard.recentFeedback.map((entry) =>
                    h(
                      "tr",
                      { key: entry.id },
                      h("td", null, entry.reviewer ? entry.reviewer.name : "Unknown"),
                      h("td", null, entry.reviewee ? entry.reviewee.name : "Unknown"),
                      h("td", null, entry.review ? entry.review.cycle : "Unknown"),
                      h("td", null, entry.rating ? `${entry.rating}/5` : "N/A"),
                      h("td", null, formatDateTime(entry.submittedAt))
                    )
                  )
                )
              )
            )
          : h(EmptyState, { message: "Feedback submissions will appear here once employees respond." })
      )
    )
  );
}

function EmployeesPage({ employees, onSaveEmployee, onDeleteEmployee }) {
  const blankForm = {
    name: "",
    email: "",
    department: "",
    title: "",
    isAdmin: false,
  };

  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  const beginCreate = () => {
    setEditingId("");
    setForm(blankForm);
  };

  const beginEdit = (employee) => {
    setEditingId(employee.id);
    setForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      title: employee.title,
      isAdmin: employee.isAdmin,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      await onSaveEmployee(form, editingId);
      beginCreate();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (employee) => {
    if (!window.confirm(`Remove ${employee.name}? This only works if they are not tied to a review or assignment.`)) {
      return;
    }

    await onDeleteEmployee(employee.id);

    if (editingId === employee.id) {
      beginCreate();
    }
  };

  return h(
    "div",
    { className: "content-grid" },
    h(
      Panel,
      {
        title: "Employee Directory",
        copy: "Manage the people who can be reviewed or asked to submit feedback.",
        actions: h(
          "button",
          { type: "button", className: "button", onClick: beginCreate },
          "New employee"
        ),
      },
      employees.length
        ? h(
            "div",
            { className: "table-wrap" },
            h(
              "table",
              { className: "data-table" },
              h(
                "thead",
                null,
                h(
                  "tr",
                  null,
                  h("th", null, "Employee"),
                  h("th", null, "Department"),
                  h("th", null, "Role"),
                  h("th", null, "Access"),
                  h("th", null, "Actions")
                )
              ),
              h(
                "tbody",
                null,
                employees.map((employee) =>
                  h(
                    "tr",
                    { key: employee.id },
                    h(
                      "td",
                      null,
                      h(
                        "div",
                        { className: "stack" },
                        h("strong", null, employee.name),
                        h("span", { className: "muted" }, employee.email)
                      )
                    ),
                    h("td", null, employee.department),
                    h("td", null, employee.title),
                    h(
                      "td",
                      null,
                      h(Badge, { tone: employee.isAdmin ? "primary" : "neutral" }, employee.isAdmin ? "Admin" : "Employee")
                    ),
                    h(
                      "td",
                      null,
                      h(
                        "div",
                        { className: "inline-actions" },
                        h(
                          "button",
                          { type: "button", className: "button small", onClick: () => beginEdit(employee) },
                          "Edit"
                        ),
                        h(
                          "button",
                          { type: "button", className: "button small danger", onClick: () => handleDelete(employee) },
                          "Delete"
                        )
                      )
                    )
                  )
                )
              )
            )
          )
        : h(EmptyState, { message: "Add the first employee to start building the review roster." })
    ),
    h(
      Panel,
      {
        title: editingId ? "Edit Employee" : "Add Employee",
        copy: "Create staff records for both admins and standard employees.",
      },
      h(
        "form",
        { onSubmit: handleSubmit },
        h(
          "div",
          { className: "grid-form" },
          h(
            Field,
            { label: "Full name" },
            h("input", {
              className: "input",
              value: form.name,
              onChange: (event) => setForm({ ...form, name: event.target.value }),
              placeholder: "Aisha Khan",
            })
          ),
          h(
            Field,
            { label: "Email address" },
            h("input", {
              className: "input",
              value: form.email,
              onChange: (event) => setForm({ ...form, email: event.target.value }),
              placeholder: "name@cyseck.test",
              type: "email",
            })
          ),
          h(
            Field,
            { label: "Department" },
            h("input", {
              className: "input",
              value: form.department,
              onChange: (event) => setForm({ ...form, department: event.target.value }),
              placeholder: "Engineering",
            })
          ),
          h(
            Field,
            { label: "Job title" },
            h("input", {
              className: "input",
              value: form.title,
              onChange: (event) => setForm({ ...form, title: event.target.value }),
              placeholder: "Engineering Manager",
            })
          ),
          h(
            Field,
            { label: "Access", full: true, helper: "Admins can manage employees, reviews, and assignments." },
            h(
              "select",
              {
                className: "select",
                value: form.isAdmin ? "admin" : "employee",
                onChange: (event) => setForm({ ...form, isAdmin: event.target.value === "admin" }),
              },
              h("option", { value: "employee" }, "Employee"),
              h("option", { value: "admin" }, "Admin")
            )
          )
        ),
        h(
          "div",
          { className: "form-footer" },
          editingId
            ? h(
                "button",
                { type: "button", className: "button", onClick: beginCreate },
                "Cancel"
              )
            : null,
          h(
            "button",
            { type: "submit", className: "button primary", disabled: saving },
            saving ? "Saving..." : editingId ? "Save changes" : "Create employee"
          )
        )
      )
    )
  );
}

function ReviewsPage({ employees, reviews, onSaveReview }) {
  const blankForm = {
    title: "Q2 2026 Performance Review",
    cycle: "Q2 2026",
    revieweeId: "",
    dueDate: "",
    status: "Open",
    summary: "",
  };

  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!form.revieweeId && employees.length) {
      setForm((current) => ({
        ...current,
        revieweeId: employees.find((employee) => !employee.isAdmin)?.id || employees[0].id,
      }));
    }
  }, [employees, form.revieweeId]);

  const resetForm = () => {
    setEditingId("");
    setForm({
      ...blankForm,
      revieweeId: employees.find((employee) => !employee.isAdmin)?.id || employees[0]?.id || "",
    });
  };

  const beginEdit = (review) => {
    setEditingId(review.id);
    setForm({
      title: review.title,
      cycle: review.cycle,
      revieweeId: review.revieweeId,
      dueDate: review.dueDate,
      status: review.status,
      summary: review.summary || "",
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      await onSaveReview(form, editingId);
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return h(
    "div",
    { className: "content-grid" },
    h(
      Panel,
      {
        title: "Performance Reviews",
        copy: "Each review belongs to one reviewee and can collect feedback from multiple assigned reviewers.",
      },
      reviews.length
        ? h(
            "div",
            { className: "table-wrap" },
            h(
              "table",
              { className: "data-table" },
              h(
                "thead",
                null,
                h(
                  "tr",
                  null,
                  h("th", null, "Review"),
                  h("th", null, "Reviewee"),
                  h("th", null, "Due"),
                  h("th", null, "Status"),
                  h("th", null, "Actions")
                )
              ),
              h(
                "tbody",
                null,
                reviews.map((review) =>
                  h(
                    "tr",
                    { key: review.id },
                    h(
                      "td",
                      null,
                      h("div", { className: "stack" }, h("strong", null, review.title), h("span", { className: "muted" }, review.summary || "No summary"))
                    ),
                    h("td", null, review.reviewee ? review.reviewee.name : "Unknown"),
                    h("td", null, formatDate(review.dueDate)),
                    h(
                      "td",
                      null,
                      h(Badge, { tone: review.status === "Open" ? "warning" : "success" }, review.status)
                    ),
                    h(
                      "td",
                      null,
                      h(
                        "button",
                        { type: "button", className: "button small", onClick: () => beginEdit(review) },
                        "Edit"
                      )
                    )
                  )
                )
              )
            )
          )
        : h(EmptyState, { message: "No reviews yet. Create one to start assigning feedback participants." })
    ),
    h(
      Panel,
      {
        title: editingId ? "Edit Review" : "Create Review",
        copy: "Review cycles can stay open while feedback is collected, then move to closed once complete.",
      },
      h(
        "form",
        { onSubmit: handleSubmit },
        h(
          "div",
          { className: "grid-form" },
          h(
            Field,
            { label: "Review title" },
            h("input", {
              className: "input",
              value: form.title,
              onChange: (event) => setForm({ ...form, title: event.target.value }),
            })
          ),
          h(
            Field,
            { label: "Cycle label" },
            h("input", {
              className: "input",
              value: form.cycle,
              onChange: (event) => setForm({ ...form, cycle: event.target.value }),
            })
          ),
          h(
            Field,
            { label: "Reviewee" },
            h(
              "select",
              {
                className: "select",
                value: form.revieweeId,
                onChange: (event) => setForm({ ...form, revieweeId: event.target.value }),
              },
              employees.map((employee) =>
                h("option", { key: employee.id, value: employee.id }, `${employee.name} (${employee.title})`)
              )
            )
          ),
          h(
            Field,
            { label: "Due date" },
            h("input", {
              className: "input",
              type: "date",
              value: form.dueDate,
              onChange: (event) => setForm({ ...form, dueDate: event.target.value }),
            })
          ),
          h(
            Field,
            { label: "Status", full: true },
            h(
              "select",
              {
                className: "select",
                value: form.status,
                onChange: (event) => setForm({ ...form, status: event.target.value }),
              },
              h("option", { value: "Open" }, "Open"),
              h("option", { value: "Closed" }, "Closed")
            )
          ),
          h(
            Field,
            { label: "Summary", full: true, helper: "Optional context to guide what feedback should focus on." },
            h("textarea", {
              className: "textarea",
              value: form.summary,
              onChange: (event) => setForm({ ...form, summary: event.target.value }),
              placeholder: "Focus on collaboration, delivery, leadership, and growth areas.",
            })
          )
        ),
        h(
          "div",
          { className: "form-footer" },
          editingId
            ? h(
                "button",
                { type: "button", className: "button", onClick: resetForm },
                "Cancel"
              )
            : null,
          h(
            "button",
            { type: "submit", className: "button primary", disabled: saving },
            saving ? "Saving..." : editingId ? "Save review" : "Create review"
          )
        )
      )
    )
  );
}

function AssignmentsPage({ employees, reviews, assignments, onCreateAssignment, onDeleteAssignment }) {
  const blankForm = {
    reviewId: reviews[0] ? reviews[0].id : "",
    reviewerId: employees[0] ? employees[0].id : "",
    relation: RELATION_OPTIONS[0],
  };

  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm((current) => ({
      reviewId: current.reviewId || reviews[0]?.id || "",
      reviewerId: current.reviewerId || employees[0]?.id || "",
      relation: current.relation || RELATION_OPTIONS[0],
    }));
  }, [reviews, employees]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      await onCreateAssignment(form);
      setForm({
        reviewId: form.reviewId,
        reviewerId: employees[0]?.id || "",
        relation: RELATION_OPTIONS[0],
      });
    } finally {
      setSaving(false);
    }
  };

  return h(
    "div",
    { className: "content-grid" },
    h(
      Panel,
      {
        title: "Reviewer Assignments",
        copy: "Every assignment connects one reviewer to one employee review.",
      },
      assignments.length
        ? h(
            "div",
            { className: "table-wrap" },
            h(
              "table",
              { className: "data-table" },
              h(
                "thead",
                null,
                h(
                  "tr",
                  null,
                  h("th", null, "Reviewer"),
                  h("th", null, "Reviewee"),
                  h("th", null, "Review"),
                  h("th", null, "Relationship"),
                  h("th", null, "Status"),
                  h("th", null, "Actions")
                )
              ),
              h(
                "tbody",
                null,
                assignments.map((assignment) =>
                  h(
                    "tr",
                    { key: assignment.id },
                    h("td", null, assignment.reviewer ? assignment.reviewer.name : "Unknown"),
                    h("td", null, assignment.reviewee ? assignment.reviewee.name : "Unknown"),
                    h(
                      "td",
                      null,
                      h("div", { className: "stack" }, h("strong", null, assignment.review ? assignment.review.title : "Unknown"), h("span", { className: "muted" }, assignment.review ? assignment.review.cycle : ""))
                    ),
                    h("td", null, assignment.relation),
                    h(
                      "td",
                      null,
                      h(
                        Badge,
                        { tone: assignment.submittedAt ? "success" : "warning" },
                        assignment.submittedAt ? "Submitted" : "Pending"
                      )
                    ),
                    h(
                      "td",
                      null,
                      h(
                        "button",
                        {
                          type: "button",
                          className: "button small danger",
                          onClick: async () => {
                            if (!window.confirm("Remove this reviewer assignment?")) {
                              return;
                            }

                            await onDeleteAssignment(assignment.id);
                          },
                        },
                        "Remove"
                      )
                    )
                  )
                )
              )
            )
          )
        : h(EmptyState, { message: "No assignments yet. Create one to request feedback from another employee." })
    ),
    h(
      Panel,
      {
        title: "Assign Reviewer",
        copy: "Pick a review, pick a reviewer, and define how they relate to the reviewee.",
      },
      h(
        "form",
        { onSubmit: handleSubmit },
        h(
          "div",
          { className: "grid-form" },
          h(
            Field,
            { label: "Review" },
            h(
              "select",
              {
                className: "select",
                value: form.reviewId,
                onChange: (event) => setForm({ ...form, reviewId: event.target.value }),
              },
              reviews.map((review) =>
                h(
                  "option",
                  { key: review.id, value: review.id },
                  `${review.reviewee ? review.reviewee.name : "Unknown"} - ${review.cycle}`
                )
              )
            )
          ),
          h(
            Field,
            { label: "Reviewer" },
            h(
              "select",
              {
                className: "select",
                value: form.reviewerId,
                onChange: (event) => setForm({ ...form, reviewerId: event.target.value }),
              },
              employees.map((employee) =>
                h("option", { key: employee.id, value: employee.id }, `${employee.name} (${employee.title})`)
              )
            )
          ),
          h(
            Field,
            { label: "Relationship", full: true },
            h(
              "select",
              {
                className: "select",
                value: form.relation,
                onChange: (event) => setForm({ ...form, relation: event.target.value }),
              },
              RELATION_OPTIONS.map((option) => h("option", { key: option, value: option }, option))
            )
          )
        ),
        h(
          "div",
          { className: "form-footer" },
          h(
            "button",
            { type: "submit", className: "button primary", disabled: saving || !reviews.length || !employees.length },
            saving ? "Saving..." : "Create assignment"
          )
        )
      )
    )
  );
}

function FeedbackPage({ employees, assignments, selectedEmployeeId, onSelectEmployee, onSubmitFeedback }) {
  const [drafts, setDrafts] = useState({});
  const [submittingId, setSubmittingId] = useState("");

  const filteredAssignments = useMemo(
    () => assignments.filter((assignment) => assignment.reviewerId === selectedEmployeeId),
    [assignments, selectedEmployeeId]
  );

  const pendingAssignments = filteredAssignments.filter((assignment) => !assignment.submittedAt);
  const submittedAssignments = filteredAssignments.filter((assignment) => assignment.submittedAt);

  const updateDraft = (assignmentId, field, value) => {
    setDrafts((current) => ({
      ...current,
      [assignmentId]: {
        feedback: current[assignmentId]?.feedback || "",
        rating: current[assignmentId]?.rating || "",
        [field]: value,
      },
    }));
  };

  const getDraft = (assignment) => {
    return (
      drafts[assignment.id] || {
        feedback: assignment.feedback || "",
        rating: assignment.rating || "",
      }
    );
  };

  const handleSubmit = async (assignment) => {
    const draft = getDraft(assignment);
    setSubmittingId(assignment.id);

    try {
      await onSubmitFeedback(assignment.id, draft);
      setDrafts((current) => ({
        ...current,
        [assignment.id]: {
          feedback: "",
          rating: "",
        },
      }));
    } finally {
      setSubmittingId("");
    }
  };

  return h(
    Fragment,
    null,
    h(
      Panel,
      {
        title: "Acting as Employee",
        copy: "Because authentication is out of scope here, switch between employees to simulate each person’s feedback inbox.",
      },
      h(
        "div",
        { className: "grid-form" },
        h(
          Field,
          { label: "Current employee", full: true },
          h(
            "select",
            {
              className: "select",
              value: selectedEmployeeId,
              onChange: (event) => onSelectEmployee(event.target.value),
            },
            employees.map((employee) =>
              h("option", { key: employee.id, value: employee.id }, `${employee.name}${employee.isAdmin ? " (Admin)" : ""}`)
            )
          )
        )
      )
    ),
    h(
      "div",
      { className: "feedback-grid" },
      pendingAssignments.length
        ? pendingAssignments.map((assignment) => {
            const draft = getDraft(assignment);

            return h(
              "section",
              { key: assignment.id, className: "feedback-card" },
              h("strong", null, assignment.review ? assignment.review.title : "Performance Review"),
              h(
                "div",
                { className: "meta-row" },
                h(Badge, { tone: "warning" }, "Pending"),
                h(Badge, { tone: "neutral" }, assignment.relation)
              ),
              h("div", { className: "muted" }, `For ${assignment.reviewee ? assignment.reviewee.name : "Unknown"} · due ${assignment.review ? formatDate(assignment.review.dueDate) : "Unknown"}`),
              h(
                Field,
                { label: "Rating" },
                h(
                  "select",
                  {
                    className: "select",
                    value: draft.rating,
                    onChange: (event) => updateDraft(assignment.id, "rating", event.target.value),
                  },
                  h("option", { value: "" }, "Select a rating"),
                  [1, 2, 3, 4, 5].map((value) => h("option", { key: value, value }, `${value} / 5`))
                )
              ),
              h(
                Field,
                { label: "Feedback" },
                h("textarea", {
                  className: "textarea",
                  value: draft.feedback,
                  onChange: (event) => updateDraft(assignment.id, "feedback", event.target.value),
                  placeholder: "Share strengths, impact, and any growth suggestions.",
                })
              ),
              h(
                "div",
                { className: "form-footer" },
                h(
                  "button",
                  {
                    type: "button",
                    className: "button primary",
                    disabled: submittingId === assignment.id,
                    onClick: () => handleSubmit(assignment),
                  },
                  submittingId === assignment.id ? "Submitting..." : "Submit feedback"
                )
              )
            );
          })
        : h(EmptyState, { message: "No pending feedback is assigned to this employee right now." }),
      submittedAssignments.length
        ? submittedAssignments.map((assignment) =>
            h(
              "section",
              { key: assignment.id, className: "feedback-card" },
              h("strong", null, assignment.review ? assignment.review.title : "Performance Review"),
              h(
                "div",
                { className: "meta-row" },
                h(Badge, { tone: "success" }, "Submitted"),
                h(Badge, { tone: "neutral" }, assignment.relation)
              ),
              h("div", { className: "muted" }, `For ${assignment.reviewee ? assignment.reviewee.name : "Unknown"} · submitted ${formatDateTime(assignment.submittedAt)}`),
              h("div", null, h("strong", null, "Rating: "), `${assignment.rating}/5`),
              h("div", { className: "muted" }, assignment.feedback)
            )
          )
        : h(EmptyState, { message: "Submitted feedback from this employee will appear here." })
    )
  );
}

function App() {
  const [route, navigate] = useHashRoute();
  const [dashboard, setDashboard] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");

  const routeMeta = NAV_ITEMS.find((item) => item.id === route) || NAV_ITEMS[0];

  const refreshAll = async ({ silent } = {}) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const [dashboardData, employeeData, reviewData, assignmentData] = await Promise.all([
        api.getDashboard(),
        api.getEmployees(),
        api.getReviews(),
        api.getAssignments(),
      ]);

      setDashboard(dashboardData);
      setEmployees(employeeData);
      setReviews(reviewData);
      setAssignments(assignmentData);

      if (!selectedEmployeeId) {
        const firstPendingAssignee = assignmentData.find((assignment) => !assignment.submittedAt);
        const fallbackEmployee = firstPendingAssignee ? firstPendingAssignee.reviewerId : employeeData[0]?.id || "";
        setSelectedEmployeeId(fallbackEmployee);
      } else if (!employeeData.some((employee) => employee.id === selectedEmployeeId)) {
        setSelectedEmployeeId(employeeData[0]?.id || "");
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    refreshAll().catch((error) => {
      setNotice({ type: "error", message: error.message });
      setLoading(false);
    });
  }, []);

  const runMutation = async (work, successMessage) => {
    try {
      await work();
      await refreshAll({ silent: true });
      setNotice({ type: "success", message: successMessage });
    } catch (error) {
      setNotice({ type: "error", message: error.message });
      throw error;
    }
  };

  const saveEmployee = (form, employeeId) =>
    runMutation(
      () =>
        employeeId
          ? api.updateEmployee(employeeId, form)
          : api.createEmployee(form),
      employeeId ? "Employee updated successfully." : "Employee created successfully."
    );

  const deleteEmployee = (employeeId) =>
    runMutation(() => api.deleteEmployee(employeeId), "Employee removed successfully.");

  const saveReview = (form, reviewId) =>
    runMutation(
      () =>
        reviewId
          ? api.updateReview(reviewId, form)
          : api.createReview(form),
      reviewId ? "Review updated successfully." : "Review created successfully."
    );

  const createAssignment = (form) =>
    runMutation(() => api.createAssignment(form), "Reviewer assignment created successfully.");

  const deleteAssignment = (assignmentId) =>
    runMutation(() => api.deleteAssignment(assignmentId), "Reviewer assignment removed successfully.");

  const submitFeedback = (assignmentId, payload) =>
    runMutation(() => api.submitFeedback(assignmentId, payload), "Feedback submitted successfully.");

  if (loading || !dashboard) {
    return h("div", { className: "loading-shell" }, "Loading challenge app...");
  }

  let pageContent = null;
  if (route === "dashboard") {
    pageContent = h(DashboardPage, { dashboard });
  } else if (route === "employees") {
    pageContent = h(EmployeesPage, {
      employees,
      onSaveEmployee: saveEmployee,
      onDeleteEmployee: deleteEmployee,
    });
  } else if (route === "reviews") {
    pageContent = h(ReviewsPage, {
      employees,
      reviews,
      onSaveReview: saveReview,
    });
  } else if (route === "assignments") {
    pageContent = h(AssignmentsPage, {
      employees,
      reviews,
      assignments,
      onCreateAssignment: createAssignment,
      onDeleteAssignment: deleteAssignment,
    });
  } else if (route === "feedback") {
    pageContent = h(FeedbackPage, {
      employees,
      assignments,
      selectedEmployeeId,
      onSelectEmployee: setSelectedEmployeeId,
      onSubmitFeedback: submitFeedback,
    });
  }

  return h(
    "div",
    { className: "app-shell" },
    h(Sidebar, { route, onNavigate: navigate }),
    h(
      "main",
      { className: "main-shell" },
      h(
        "div",
        { className: "topbar" },
        h(
          "div",
          null,
          h("h1", { className: "page-title" }, routeMeta.label),
          h("p", { className: "page-copy" }, routeMeta.copy)
        ),
        route === "feedback" && selectedEmployeeId
          ? h(
              Badge,
              { tone: "primary" },
              `Current employee: ${employees.find((employee) => employee.id === selectedEmployeeId)?.name || "Unknown"}`
            )
          : null
      ),
      h(Notice, { notice, onDismiss: () => setNotice(null) }),
      pageContent
    )
  );
}

const root = ReactDOM.createRoot(document.getElementById("app"));
root.render(h(App));
