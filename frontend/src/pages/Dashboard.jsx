
import { useEffect, useState } from "react";
import "./Dashboard.css";
import { useAuth } from "../context/AuthContext";

import {
  getLists,
  createList,
  updateList,
  deleteList,
  getTasks,
  createTask,
  updateTask,
  completeTask,
  reopenTask,
  deleteTask,
} from "../services/api";

function Dashboard() {
  const { user } = useAuth();

  // Navigation
  const [activeView, setActiveView] = useState("All Tasks");

  // Lists
  const [lists, setLists] = useState([]);
  const [listsLoading, setListsLoading] = useState(true);
  const [listsError, setListsError] = useState("");

  const [selectedList, setSelectedList] = useState(null);
  const [editingList, setEditingList] = useState(null);

  // Tasks
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState("");

  // List modal
  const [showCreateList, setShowCreateList] = useState(false);
  const [listName, setListName] = useState("");
  const [listDescription, setListDescription] = useState("");
  const [creatingList, setCreatingList] = useState(false);
  const [createListError, setCreateListError] = useState("");

  // Task modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [savingTask, setSavingTask] = useState(false);
  const [taskFormError, setTaskFormError] = useState("");

  // Task action state
  const [actionError, setActionError] = useState("");
  const [processingTaskId, setProcessingTaskId] = useState(null);

  const navigation = [
    { name: "All Tasks", icon: "▦" },
    { name: "Today", icon: "◷" },
    { name: "Upcoming", icon: "▤" },
    { name: "Completed", icon: "✓" },
  ];

  // Fetch lists
  const fetchLists = async () => {
    try {
      setListsLoading(true);
      setListsError("");

      const data = await getLists();
      setLists(data);
    } catch (error) {
      setListsError(
        error.response?.data?.detail ||
          "Unable to load your task lists."
      );
    } finally {
      setListsLoading(false);
    }
  };

  useEffect(() => {
    fetchLists();
  }, []);

  // Fetch tasks belonging to a list
  const handleOpenList = async (list) => {
    setSelectedList(list);
    setTasks([]);
    setTasksError("");
    setActionError("");
    setTasksLoading(true);

    try {
      const data = await getTasks(list.id);
      setTasks(data);
    } catch (error) {
      setTasksError(
        error.response?.data?.detail ||
          "Unable to load tasks for this list."
      );
    } finally {
      setTasksLoading(false);
    }
  };

  // Return to lists
  const handleBackToLists = () => {
    setSelectedList(null);
    setTasks([]);
    setTasksError("");
    setActionError("");
  };

  // Open list editor
  const openEditListModal = (list) => {
    setEditingList(list);
    setListName(list.name);
    setListDescription(list.description || "");
    setCreateListError("");
    setShowCreateList(true);
  };

  // Create or update a list
  const handleCreateList = async (e) => {
    e.preventDefault();

    if (!listName.trim()) {
      setCreateListError("Please enter a list name.");
      return;
    }

    try {
      setCreatingList(true);
      setCreateListError("");

      const listData = {
        name: listName.trim(),
        description: listDescription.trim() || null,
      };

      if (editingList) {
        const updatedList = await updateList(editingList.id, listData);
        setLists((previous) =>
          previous.map((list) =>
            list.id === editingList.id ? updatedList : list
          )
        );
        if (selectedList?.id === editingList.id) {
          setSelectedList(updatedList);
        }
      } else {
        const newList = await createList(listData);
        setLists((previous) => [newList, ...previous]);
      }

      setListName("");
      setListDescription("");
      setEditingList(null);
      setShowCreateList(false);
    } catch (error) {
      setCreateListError(
        error.response?.data?.detail ||
          (editingList ? "Unable to update your list." : "Unable to create your list.")
      );
    } finally {
      setCreatingList(false);
    }
  };

  // Delete a list and all tasks belonging to it
  const handleDeleteList = async (list) => {
    const confirmed = window.confirm(
      `Delete "${list.name}" and all its tasks? This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setActionError("");
      await deleteList(list.id);
      setLists((previous) => previous.filter((item) => item.id !== list.id));
      if (selectedList?.id === list.id) {
        setSelectedList(null);
        setTasks([]);
      }
    } catch (error) {
      setListsError(
        error.response?.data?.detail || "Unable to delete this list."
      );
    }
  };

  // Open task creation modal
  const openCreateTaskModal = () => {
    setEditingTask(null);
    setTaskTitle("");
    setTaskDescription("");
    setTaskFormError("");
    setShowTaskModal(true);
  };

  // Open task editing modal
  const openEditTaskModal = (task) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || "");
    setTaskFormError("");
    setShowTaskModal(true);
  };

  // Create or update a task
  const handleSaveTask = async (e) => {
    e.preventDefault();

    if (!taskTitle.trim()) {
      setTaskFormError("Please enter a task title.");
      return;
    }

    if (!selectedList) return;

    try {
      setSavingTask(true);
      setTaskFormError("");

      const taskData = {
        title: taskTitle.trim(),
        description: taskDescription.trim() || null,
      };

      if (editingTask) {
        const updatedTask = await updateTask(
          editingTask.id,
          taskData
        );

        setTasks((previous) =>
          previous.map((task) =>
            task.id === editingTask.id ? updatedTask : task
          )
        );
      } else {
        const newTask = await createTask(
          selectedList.id,
          taskData
        );

        setTasks((previous) => [newTask, ...previous]);

        setLists((previous) =>
          previous.map((list) =>
            list.id === selectedList.id
              ? {
                  ...list,
                  open_task_count:
                    (list.open_task_count || 0) + 1,
                }
              : list
          )
        );
      }

      setShowTaskModal(false);
      setEditingTask(null);
      setTaskTitle("");
      setTaskDescription("");
    } catch (error) {
      setTaskFormError(
        error.response?.data?.detail ||
          "Unable to save your task."
      );
    } finally {
      setSavingTask(false);
    }
  };

  // Complete or reopen a task
  const handleToggleTask = async (task) => {
    try {
      setProcessingTaskId(task.id);
      setActionError("");

      const updatedTask = task.is_completed
        ? await reopenTask(task.id)
        : await completeTask(task.id);

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? updatedTask : item
        )
      );

      const countChange = task.is_completed ? 1 : -1;

      setLists((previous) =>
        previous.map((list) =>
          list.id === selectedList.id
            ? {
                ...list,
                open_task_count: Math.max(
                  0,
                  (list.open_task_count || 0) + countChange
                ),
              }
            : list
        )
      );
    } catch (error) {
      setActionError(
        error.response?.data?.detail ||
          "Unable to update task status."
      );
    } finally {
      setProcessingTaskId(null);
    }
  };

  // Delete a task
  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    try {
      setProcessingTaskId(task.id);
      setActionError("");

      await deleteTask(task.id);

      setTasks((previous) =>
        previous.filter((item) => item.id !== task.id)
      );

      if (!task.is_completed) {
        setLists((previous) =>
          previous.map((list) =>
            list.id === selectedList.id
              ? {
                  ...list,
                  open_task_count: Math.max(
                    0,
                    (list.open_task_count || 0) - 1
                  ),
                }
              : list
          )
        );
      }
    } catch (error) {
      setActionError(
        error.response?.data?.detail ||
          "Unable to delete task."
      );
    } finally {
      setProcessingTaskId(null);
    }
  };

  // Dashboard statistics
  const totalOpenTasks = lists.reduce(
    (total, list) => total + (list.open_task_count || 0),
    0
  );

  const completedTasks = tasks.filter(
    (task) => task.is_completed
  ).length;

  const pendingTasks = tasks.filter(
    (task) => !task.is_completed
  ).length;

  const displayedTasks = tasks.filter((task) => {
    if (activeView === "Completed") {
      return task.is_completed;
    }

    if (activeView === "Today" || activeView === "Upcoming") {
      return false;
    }

    return true;
  });

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="dashboard-sidebar">

        <div className="dashboard-brand">
          <div className="brand-mark">C</div>
          <span>Clique Tasks</span>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">WORKSPACE</p>

          <nav className="sidebar-navigation">
            {navigation.map((item) => (
              <button
                key={item.name}
                className={`sidebar-link ${
                  activeView === item.name ? "active" : ""
                }`}
                onClick={() => {
                  setActiveView(item.name);
                  handleBackToLists();
                }}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">

          <button className="sidebar-link">
            <span className="nav-icon">⚙</span>
            <span>Settings</span>
          </button>

          <div className="sidebar-user">
            <div className="user-avatar">
              {user?.full_name?.charAt(0).toUpperCase() || "U"}
            </div>

            <div>
              <strong>{user?.full_name || "My Account"}</strong>
              <span>
                {user?.email ||
                  user?.username ||
                  "Personal workspace"}
              </span>
            </div>
          </div>

        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="dashboard-main">

        {/* Header */}
        <header className="dashboard-header">

          <div>
            <p className="header-eyebrow">MY WORKSPACE</p>

            <h1>
              Good day,{" "}
              {user?.full_name?.split(" ")[0] || "there"}!
            </h1>

            <p className="header-subtitle">
              Organise your work and get things done.
            </p>
          </div>

          <div className="header-actions">
            <div className="header-avatar">
              {user?.full_name?.charAt(0).toUpperCase() || "U"}
            </div>
          </div>

        </header>

        {/* Dashboard Content */}
        <section className="dashboard-content">

          <div className="dashboard-section-heading">
            <div>
              <h2>Overview</h2>
              <p>Here's what's happening with your tasks.</p>
            </div>
          </div>

          {/* Statistics */}
          <div className="stats-grid">

            <div className="stat-card">
              <span className="stat-label">
                {selectedList ? "Total tasks" : "Open tasks"}
              </span>

              <strong>
                {selectedList ? tasks.length : totalOpenTasks}
              </strong>

              <span className="stat-description">
                {selectedList
                  ? "In this list"
                  : "Across all your lists"}
              </span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Completed</span>

              <strong>
                {selectedList ? completedTasks : "—"}
              </strong>

              <span className="stat-description">
                {selectedList
                  ? "Tasks you've finished"
                  : "Open a list to see completed tasks"}
              </span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Pending</span>

              <strong>
                {selectedList ? pendingTasks : totalOpenTasks}
              </strong>

              <span className="stat-description">
                Tasks waiting for you
              </span>
            </div>

          </div>

          {/* Main Tasks Panel */}
          <section className="tasks-panel">

            {/* Panel Header */}
            <div className="tasks-panel-heading">

              <div>
                {selectedList ? (
                  <>
                    <button
                      type="button"
                      className="back-button"
                      onClick={handleBackToLists}
                    >
                      ← Back to lists
                    </button>

                    <h2>{selectedList.name}</h2>

                    <p>
                      {selectedList.description ||
                        "Manage your tasks."}
                    </p>
                  </>
                ) : (
                  <>
                    <h2>{activeView}</h2>
                    <p>Your task lists and activities.</p>
                  </>
                )}
              </div>

              {selectedList ? (
                <button
                  type="button"
                  className="primary-button"
                  onClick={openCreateTaskModal}
                >
                  + Add Task
                </button>
              ) : (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    setEditingList(null);
                    setListName("");
                    setListDescription("");
                    setCreateListError("");
                    setShowCreateList(true);
                  }}
                >
                  + New List
                </button>
              )}

            </div>

            {/* List Display */}
            {!selectedList && (
              <div className="task-lists">

                {listsLoading ? (
                  <p className="list-message">
                    Loading your lists...
                  </p>
                ) : listsError ? (
                  <p className="list-error">{listsError}</p>
                ) : lists.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">✓</div>
                    <h3>No task lists yet</h3>
                    <p>
                      Create your first list to start organising
                      your tasks.
                    </p>
                  </div>
                ) : (
                  <div className="lists-grid">

                    {lists.map((list) => (
                      <div
                        className="list-card"
                        key={list.id}
                        onClick={() => handleOpenList(list)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" ||
                            e.key === " "
                          ) {
                            e.preventDefault();
                            handleOpenList(list);
                          }
                        }}
                      >
                        <div className="list-card-icon">▤</div>

                        <h3>{list.name}</h3>

                        <p>
                          {list.description || "No description"}
                        </p>

                        <span>
                          {list.open_task_count} open{" "}
                          {list.open_task_count === 1
                            ? "task"
                            : "tasks"}
                        </span>
                        <div className="list-card-actions">
                          <button
                            type="button"
                            className="list-action-button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditListModal(list);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="list-action-button delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteList(list);
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}

                  </div>
                )}

              </div>
            )}

            {/* Selected List Tasks */}
            {selectedList && (
              <div className="task-list-content">

                {tasksLoading ? (
                  <p className="list-message">
                    Loading tasks...
                  </p>
                ) : tasksError ? (
                  <p className="list-error">{tasksError}</p>
                ) : (
                  <>
                    {actionError && (
                      <p className="list-error">{actionError}</p>
                    )}

                    {displayedTasks.length === 0 ? (
                      <div className="empty-state">
                        <div className="empty-state-icon">✓</div>

                        <h3>
                          {activeView === "Completed"
                            ? "No completed tasks"
                            : "No tasks yet"}
                        </h3>

                        <p>
                          {activeView === "Completed"
                            ? "Completed tasks will appear here."
                            : "Add your first task to get started."}
                        </p>
                      </div>
                    ) : (
                      <div className="tasks-list">

                        {displayedTasks.map((task) => (
                          <div
                            className="task-item"
                            key={task.id}
                          >
                            <button
                              type="button"
                              className={`task-checkbox ${
                                task.is_completed ? "checked" : ""
                              }`}
                              onClick={() => handleToggleTask(task)}
                              disabled={
                                processingTaskId === task.id
                              }
                              aria-label={
                                task.is_completed
                                  ? "Reopen task"
                                  : "Complete task"
                              }
                            >
                              {task.is_completed ? "✓" : ""}
                            </button>

                            <div className="task-item-content">
                              <h3
                                className={
                                  task.is_completed
                                    ? "completed-task"
                                    : ""
                                }
                              >
                                {task.title}
                              </h3>

                              {task.description && (
                                <p>{task.description}</p>
                              )}

                              <span
                                className={
                                  task.is_completed
                                    ? "task-status completed"
                                    : "task-status pending"
                                }
                              >
                                {task.is_completed
                                  ? "Completed"
                                  : "Pending"}
                              </span>
                            </div>

                            <div className="task-actions">

                              <button
                                type="button"
                                className="task-action-button"
                                onClick={() =>
                                  openEditTaskModal(task)
                                }
                                disabled={
                                  processingTaskId === task.id
                                }
                                title="Edit task"
                              >
                                ✎
                              </button>

                              <button
                                type="button"
                                className="task-action-button delete"
                                onClick={() =>
                                  handleDeleteTask(task)
                                }
                                disabled={
                                  processingTaskId === task.id
                                }
                                title="Delete task"
                              >
                                ×
                              </button>

                            </div>
                          </div>
                        ))}

                      </div>
                    )}
                  </>
                )}

              </div>
            )}

            {/* Create List Modal */}
            {showCreateList && (
              <div
                className="modal-overlay"
                onClick={(e) => {
                  if (
                    e.target === e.currentTarget &&
                    !creatingList
                  ) {
                    setShowCreateList(false);
                  }
                }}
              >
                <div className="create-list-modal">

                  <div className="modal-header">
                    <div>
                      <h2>{editingList ? "Edit List" : "Create a New List"}</h2>
                      <p>{editingList ? "Update your list details." : "Give your list a name and description."}</p>
                    </div>

                    <button
                      type="button"
                      className="modal-close"
                      onClick={() => {
                        setShowCreateList(false);
                        setEditingList(null);
                      }}
                      disabled={creatingList}
                    >
                      ×
                    </button>
                  </div>

                  <form onSubmit={handleCreateList}>

                    <div className="modal-form-group">
                      <label htmlFor="listName">List name</label>

                      <input
                        id="listName"
                        type="text"
                        placeholder="e.g. Work Projects"
                        value={listName}
                        onChange={(e) =>
                          setListName(e.target.value)
                        }
                        maxLength={100}
                        required
                      />
                    </div>

                    <div className="modal-form-group">
                      <label htmlFor="listDescription">
                        Description <span>(Optional)</span>
                      </label>

                      <textarea
                        id="listDescription"
                        placeholder="What is this list for?"
                        value={listDescription}
                        onChange={(e) =>
                          setListDescription(e.target.value)
                        }
                        rows={3}
                      />
                    </div>

                    {createListError && (
                      <p className="modal-error">
                        {createListError}
                      </p>
                    )}

                    <div className="modal-actions">
                      <button
                        type="button"
                        className="cancel-button"
                        onClick={() => {
                          setShowCreateList(false);
                          setEditingList(null);
                        }}
                        disabled={creatingList}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        className="primary-button"
                        disabled={creatingList}
                      >
                        {creatingList
                          ? (editingList ? "Saving..." : "Creating...")
                          : (editingList ? "Save Changes" : "Create List")}
                      </button>
                    </div>

                  </form>
                </div>
              </div>
            )}

            {/* Create / Edit Task Modal */}
            {showTaskModal && (
              <div
                className="modal-overlay"
                onClick={(e) => {
                  if (
                    e.target === e.currentTarget &&
                    !savingTask
                  ) {
                    setShowTaskModal(false);
                  }
                }}
              >
                <div className="create-list-modal">

                  <div className="modal-header">
                    <div>
                      <h2>
                        {editingTask
                          ? "Edit Task"
                          : "Create a New Task"}
                      </h2>

                      <p>
                        {editingTask
                          ? "Update your task details."
                          : `Add a task to ${selectedList?.name}.`}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="modal-close"
                      onClick={() => setShowTaskModal(false)}
                      disabled={savingTask}
                    >
                      ×
                    </button>
                  </div>

                  <form onSubmit={handleSaveTask}>

                    <div className="modal-form-group">
                      <label htmlFor="taskTitle">
                        Task title
                      </label>

                      <input
                        id="taskTitle"
                        type="text"
                        placeholder="What needs to be done?"
                        value={taskTitle}
                        onChange={(e) =>
                          setTaskTitle(e.target.value)
                        }
                        maxLength={200}
                        required
                      />
                    </div>

                    <div className="modal-form-group">
                      <label htmlFor="taskDescription">
                        Description <span>(Optional)</span>
                      </label>

                      <textarea
                        id="taskDescription"
                        placeholder="Add more details..."
                        value={taskDescription}
                        onChange={(e) =>
                          setTaskDescription(e.target.value)
                        }
                        rows={3}
                      />
                    </div>

                    {taskFormError && (
                      <p className="modal-error">
                        {taskFormError}
                      </p>
                    )}

                    <div className="modal-actions">

                      <button
                        type="button"
                        className="cancel-button"
                        onClick={() => setShowTaskModal(false)}
                        disabled={savingTask}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        className="primary-button"
                        disabled={savingTask}
                      >
                        {savingTask
                          ? "Saving..."
                          : editingTask
                            ? "Save Changes"
                            : "Add Task"}
                      </button>

                    </div>

                  </form>
                </div>
              </div>
            )}

          </section>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
