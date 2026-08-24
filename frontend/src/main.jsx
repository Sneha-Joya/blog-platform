import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const getToken = () => localStorage.getItem("token");

async function api(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(getToken()
        ? { Authorization: `Bearer ${getToken()}` }
        : {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

// ==============================
// MAIN APP
// ==============================

function App() {
  const [posts, setPosts] = useState([]);
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [view, setView] = useState("home");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [authMode, setAuthMode] = useState("login");

  // Load all posts
  const loadPosts = async () => {
    try {
      const data = await api("/posts");
      setPosts(data);
    } catch (error) {
      alert(error.message);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setView("home");
    setSelected(null);
    setEditing(null);
  };

  return (
    <div>
      {/* ================= HEADER ================= */}

      <header>
        <div className="nav">
          <h1>✦ BlogSpace</h1>

          <div>
            <button onClick={() => setView("home")}>Home</button>

            {user && (
              <button
                onClick={() => {
                  setEditing(null);
                  setView("editor");
                }}
              >
                Write
              </button>
            )}

            {user ? (
              <>
                <span className="welcome">
                  Hi, {user.name}
                </span>

                <button onClick={logout}>Logout</button>
              </>
            ) : (
              <button onClick={() => setView("auth")}>
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}

      <main>
        {/* HOME */}

        {view === "home" && (
          <Home
            posts={posts}
            onOpen={(post) => {
              setSelected(post);
              setView("post");
            }}
          />
        )}

        {/* LOGIN / REGISTER */}

        {view === "auth" && (
          <Auth
            mode={authMode}
            setMode={setAuthMode}
            onLogin={(loggedInUser) => {
              setUser(loggedInUser);
              setView("home");
              loadPosts();
            }}
          />
        )}

        {/* CREATE / EDIT */}

        {view === "editor" && (
          <Editor
            post={editing}
            onDone={() => {
              setEditing(null);
              setView("home");
              loadPosts();
            }}
          />
        )}

        {/* SINGLE POST */}

        {view === "post" && selected && (
          <PostView
            post={
              posts.find(
                (post) => post._id === selected._id
              ) || selected
            }
            user={user}
            onBack={() => setView("home")}
            refresh={loadPosts}
            onEdit={(post) => {
              setEditing(post);
              setView("editor");
            }}
          />
        )}
      </main>
    </div>
  );
}

// ==============================
// HOME PAGE
// ==============================

function Home({ posts, onOpen }) {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">
          SHARE • CREATE • CONNECT
        </p>

        <h2>
          Ideas worth
          <br />
          <i>reading.</i>
        </h2>

        <p>
          Write stories, share knowledge, and join the
          conversation.
        </p>
      </section>

      <section className="grid">
        {posts.map((post) => (
          <article
            className="card"
            key={post._id}
            onClick={() => onOpen(post)}
          >
            <div className="tag">BLOG</div>

            <h3>{post.title}</h3>

            <p>
              {post.content.slice(0, 150)}
              {post.content.length > 150 ? "…" : ""}
            </p>

            <small>
              By {post.author?.name || "User"} ·{" "}
              {new Date(post.createdAt).toLocaleDateString()}
            </small>

            <div className="comments">
              💬 {post.comments?.length || 0} comments
            </div>
          </article>
        ))}
      </section>

      {posts.length === 0 && (
        <div className="empty">
          No posts yet. Be the first to write one!
        </div>
      )}
    </>
  );
}

// ==============================
// LOGIN / REGISTER
// ==============================

function Auth({ mode, setMode, onLogin }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const submit = async (event) => {
    event.preventDefault();

    try {
      // REGISTER
      if (mode === "register") {
        await api("/auth/register", {
          method: "POST",
          body: JSON.stringify(form),
        });

        alert("Registration successful! Please login.");

        setMode("login");

        setForm({
          name: "",
          email: "",
          password: "",
        });

        return;
      }

      // LOGIN
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify(form),
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      onLogin(data.user);
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div className="auth">
      <h2>
        {mode === "login"
          ? "Welcome back"
          : "Create account"}
      </h2>

      <form onSubmit={submit}>
        {mode === "register" && (
          <input
            placeholder="Name"
            required
            value={form.name}
            onChange={(event) =>
              setForm({
                ...form,
                name: event.target.value,
              })
            }
          />
        )}

        <input
          type="email"
          placeholder="Email"
          required
          value={form.email}
          onChange={(event) =>
            setForm({
              ...form,
              email: event.target.value,
            })
          }
        />

        <input
          type="password"
          placeholder="Password"
          required
          minLength="6"
          value={form.password}
          onChange={(event) =>
            setForm({
              ...form,
              password: event.target.value,
            })
          }
        />

        <button className="primary">
          {mode === "login" ? "Login" : "Register"}
        </button>
      </form>

      <button
        className="link"
        onClick={() =>
          setMode(
            mode === "login"
              ? "register"
              : "login"
          )
        }
      >
        {mode === "login"
          ? "Need an account? Register"
          : "Already registered? Login"}
      </button>
    </div>
  );
}

// ==============================
// CREATE / EDIT POST
// ==============================

function Editor({ post, onDone }) {
  const [title, setTitle] = useState(
    post?.title || ""
  );

  const [content, setContent] = useState(
    post?.content || ""
  );

  const savePost = async (event) => {
    event.preventDefault();

    try {
      // EDIT POST
      if (post) {
        await api(`/posts/${post._id}`, {
          method: "PUT",
          body: JSON.stringify({
            title,
            content,
          }),
        });

        alert("Post updated successfully!");
      }

      // CREATE POST
      else {
        await api("/posts", {
          method: "POST",
          body: JSON.stringify({
            title,
            content,
          }),
        });

        alert("Post published successfully!");
      }

      onDone();
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div className="editor">
      <h2>
        {post ? "Edit post" : "Write a post"}
      </h2>

      <form onSubmit={savePost}>
        <input
          className="titleInput"
          placeholder="Post title"
          required
          value={title}
          onChange={(event) =>
            setTitle(event.target.value)
          }
        />

        <textarea
          placeholder="Tell your story..."
          required
          rows="14"
          value={content}
          onChange={(event) =>
            setContent(event.target.value)
          }
        />

        <button className="primary">
          {post
            ? "Save changes"
            : "Publish post"}
        </button>
      </form>
    </div>
  );
}

// ==============================
// SINGLE POST PAGE
// ==============================

function PostView({
  post,
  user,
  onBack,
  refresh,
  onEdit,
}) {
  const [comment, setComment] = useState("");

  // DELETE POST
  const deletePost = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    try {
      await api(`/posts/${post._id}`, {
        method: "DELETE",
      });

      alert("Post deleted successfully!");

      onBack();
      refresh();
    } catch (error) {
      alert(error.message);
    }
  };

  // ADD COMMENT
  const addComment = async (event) => {
    event.preventDefault();

    try {
      await api(`/posts/${post._id}/comments`, {
        method: "POST",
        body: JSON.stringify({
          text: comment,
        }),
      });

      setComment("");

      refresh();
    } catch (error) {
      alert(error.message);
    }
  };

  // DELETE COMMENT
  const deleteComment = async (commentId) => {
    const confirmed = window.confirm(
      "Delete this comment?"
    );

    if (!confirmed) return;

    try {
      await api(
        `/posts/${post._id}/comments/${commentId}`,
        {
          method: "DELETE",
        }
      );

      refresh();
    } catch (error) {
      alert(error.message);
    }
  };

  const isPostOwner =
    user &&
    String(post.author?._id) === String(user.id);

  return (
    <article className="post">
      {/* BACK */}

      <button className="back" onClick={onBack}>
        ← Back
      </button>

      <div className="tag">BLOG</div>

      {/* TITLE */}

      <h2>{post.title}</h2>

      <small>
        By {post.author?.name || "User"} ·{" "}
        {new Date(post.createdAt).toLocaleDateString()}
      </small>

      {/* CONTENT */}

      <div className="content">
        {post.content}
      </div>

      {/* EDIT / DELETE */}

      {isPostOwner && (
        <div className="actions">
          <button onClick={() => onEdit(post)}>
            Edit post
          </button>

          <button onClick={deletePost}>
            Delete post
          </button>
        </div>
      )}

      <hr />

      {/* COMMENTS */}

      <h3>
        Comments ({post.comments?.length || 0})
      </h3>

      {/* ADD COMMENT */}

      {user ? (
        <form
          className="commentForm"
          onSubmit={addComment}
        >
          <input
            value={comment}
            required
            placeholder="Add a comment..."
            onChange={(event) =>
              setComment(event.target.value)
            }
          />

          <button className="primary">
            Comment
          </button>
        </form>
      ) : (
        <p>Login to join the conversation.</p>
      )}

      {/* COMMENT LIST */}

      <div>
        {post.comments?.map((item) => (
          <div
            className="comment"
            key={item._id}
          >
            <b>
              {item.user?.name || "User"}
            </b>

            <p>{item.text}</p>

            {user &&
              String(item.user?._id) ===
                String(user.id) && (
                <button
                  onClick={() =>
                    deleteComment(item._id)
                  }
                >
                  Delete
                </button>
              )}
          </div>
        ))}
      </div>
    </article>
  );
}

// ==============================
// START REACT APPLICATION
// ==============================

createRoot(
  document.getElementById("root")
).render(<App />);