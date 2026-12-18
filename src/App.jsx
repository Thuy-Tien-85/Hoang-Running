
import { useState, useEffect } from 'react';
import './App.css';

import { db, auth } from './firebase';

import {
  collection,
  addDoc,
  onSnapshot,
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';

function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showLogin, setShowLogin] = useState(false);

  const [runs, setRuns] = useState([]);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    date: '',
    location: '',
    distance: '',
    duration: '',
    notes: ''
  };

  const [form, setForm] = useState(emptyForm);

  // Check login status
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  // Load running records for everyone
  useEffect(() => {
    if (!authReady) return;

    const unsubscribe = onSnapshot(
      collection(db, 'runs'),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data()
        }));

        records.sort((a, b) =>
          (b.date || '').localeCompare(a.date || '')
        );

        setRuns(records);
      },
      (error) => {
        setMessage('Could not load records: ' + error.message);
      }
    );

    return unsubscribe;
  }, [authReady]);

  // Admin login
  async function handleLogin(event) {
    event.preventDefault();
    setLoginError('');

    try {
      await signInWithEmailAndPassword(auth, email, password);
      setPassword('');
      setShowLogin(false);
      setEmail('');
    } catch (error) {
      setLoginError(
        'Login failed. Please check your email and password.'
      );
    }
  }

  // Logout
  async function handleLogout() {
    await signOut(auth);
    setEditingId(null);
    setForm(emptyForm);
    setShowLogin(false);
  }

  // Form changes
  function handleChange(event) {
    const { name, value } = event.target;

    setForm({
      ...form,
      [name]: value
    });
  }

  // Save a new run or update an existing run
  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');

    if (!user) return;

    try {
      const runData = {
        date: form.date,
        location: form.location,
        distance: Number(form.distance),
        duration: form.duration,
        notes: form.notes
      };

      if (editingId) {
        await updateDoc(doc(db, 'runs', editingId), {
          ...runData,
          updatedAt: serverTimestamp()
        });

        setMessage('Running record updated successfully!');
        setEditingId(null);

      } else {
        await addDoc(collection(db, 'runs'), {
          ...runData,
          createdBy: user.uid,
          createdAt: serverTimestamp()
        });

        setMessage('Your running record was saved successfully!');
      }

      setForm(emptyForm);

    } catch (error) {
      setMessage('Could not save your run: ' + error.message);
    }
  }

  // Start editing
  function handleEdit(run) {
    setEditingId(run.id);

    setForm({
      date: run.date || '',
      location: run.location || '',
      distance: String(run.distance || ''),
      duration: run.duration || '',
      notes: run.notes || ''
    });

    setMessage('');

    document.getElementById('add-run')?.scrollIntoView({
      behavior: 'smooth'
    });
  }

  // Cancel editing
  function handleCancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage('');
  }

  // Delete a running record
  async function handleDelete(runId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this running record?'
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, 'runs', runId));
      setMessage('Running record deleted successfully!');

      if (editingId === runId) {
        setEditingId(null);
        setForm(emptyForm);
      }

    } catch (error) {
      setMessage('Could not delete record: ' + error.message);
    }
  }

  const totalMiles = runs.reduce(
    (total, run) => total + Number(run.distance || 0),
    0
  );

  const totalLocations = new Set(
    runs.map(run => (run.location || '').toLowerCase())
  ).size;

  // Loading
  if (!authReady) {
    return <p>Loading Miles & Memories...</p>;
  }

  // Main public website
  return (
    <div className="website">

      {/* NAVIGATION */}
      <header className="navbar">
        <h1>Miles & Memories</h1>

        <nav>
          <a href="#home">Home</a>
          <a href="#runs">My Runs</a>
          <a href="#gallery">Gallery</a>

          {user && (
            <a href="#add-run">Add Run</a>
          )}

          {!user ? (
            <button
              type="button"
              onClick={() => setShowLogin(!showLogin)}
            >
              Admin Login
            </button>
          ) : (
            <button onClick={handleLogout}>
              Log Out
            </button>
          )}
        </nav>
      </header>

      {/* ADMIN LOGIN */}
      {!user && showLogin && (
        <section className="login-page">
          <h2>Admin Login</h2>
          <p>For the website administrators only.</p>

          <form onSubmit={handleLogin}>
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit">Log In</button>

            <button
              type="button"
              onClick={() => setShowLogin(false)}
            >
              Cancel
            </button>
          </form>

          {loginError && <p>{loginError}</p>}
        </section>
      )}

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="hero-subtitle">
            EVERY MILE TELLS A STORY
          </p>

          <h2>My Running Journey</h2>

          <p>
            Every run is a new adventure.
            Every mile is a memory worth keeping.
          </p>

          {user && (
            <a href="#add-run" className="hero-button">
              Add My Run
            </a>
          )}
        </div>
      </section>

      {/* STATISTICS */}
      <section className="statistics">
        <div className="stat-card">
          <h3>{runs.length}</h3>
          <p>Total Runs</p>
        </div>

        <div className="stat-card">
          <h3>{totalMiles.toFixed(1)}</h3>
          <p>Total Miles</p>
        </div>

        <div className="stat-card">
          <h3>{totalLocations}</h3>
          <p>Locations</p>
        </div>
      </section>

      {/* ADD OR EDIT RUN - ADMINS ONLY */}
      {user && (
        <section className="add-run" id="add-run">

          <p className="subtitle">KEEP EVERY MEMORY</p>

          <h2>
            {editingId ? 'Edit Running Record' : 'Record a New Run'}
          </h2>

          <p className="section-description">
            Every mile deserves to be remembered.
          </p>

          <form onSubmit={handleSubmit}>

            <label>Running Date</label>
            <input
              type="date"
              name="date"
              value={form.date}
              onChange={handleChange}
              required
            />

            <label>Running Location</label>
            <input
              type="text"
              name="location"
              placeholder="Example: Baton Rouge, Louisiana"
              value={form.location}
              onChange={handleChange}
              required
            />

            <label>Distance (Miles)</label>
            <input
              type="number"
              name="distance"
              placeholder="Example: 5.5"
              min="0.01"
              step="0.01"
              value={form.distance}
              onChange={handleChange}
              required
            />

            <label>Running Duration</label>
            <input
              type="text"
              name="duration"
              placeholder="Example: 45 minutes"
              value={form.duration}
              onChange={handleChange}
            />

            <label>Running Memories</label>
            <textarea
              name="notes"
              placeholder="Write about this running adventure..."
              value={form.notes}
              onChange={handleChange}
              rows="4"
            />

            <button type="submit" className="save-button">
              {editingId ? 'Update My Run' : 'Save My Run'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="cancel-button"
              >
                Cancel Editing
              </button>
            )}

          </form>

          {message && <p>{message}</p>}

        </section>
      )}

      {/* RUNNING RECORDS - EVERYONE CAN VIEW */}
      <section className="run-records" id="runs">

        <p className="subtitle">MY ADVENTURES</p>

        <h2>My Running Memories</h2>

        {runs.length === 0 ? (
          <p className="empty-message">
            Running memories will appear here.
            Check back for new adventures!
          </p>
        ) : (
          <div className="run-list">

            {runs.map(run => (
              <div className="run-card" key={run.id}>

                <h3>{run.location}</h3>

                <p>Date: {run.date}</p>

                <p>Distance: {run.distance} miles</p>

                <p>
                  Duration: {run.duration || 'Not recorded'}
                </p>

                <p>{run.notes}</p>

                {/* Only admins see these buttons */}
                {user && (
                  <div className="run-actions">

                    <button
                      type="button"
                      onClick={() => handleEdit(run)}
                      className="edit-button"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(run.id)}
                      className="delete-button"
                    >
                      Delete
                    </button>

                  </div>
                )}

              </div>
            ))}

          </div>
        )}

      </section>

      {/* RUNNING PHOTO GALLERY */}
      <section className="gallery-section" id="gallery">

        <p className="subtitle">MOMENTS ON THE ROAD</p>

        <h2>Running Photo Gallery</h2>

        <p className="section-description">
          Every road has a story. Every picture keeps a memory.
          A collection of special moments from my running journey.
        </p>

        <div className="gallery-empty">
          <p>📸</p>
          <h3>Our Running Memories</h3>
          <p>
            Photos from every run will be displayed here.
            More adventures and memories are waiting to be added!
          </p>
        </div>

      </section>

      {/* FOOTER */}
      <footer>
        <h3>Miles & Memories</h3>
        <p>Every Mile Matters.</p>
        <p>© 2026 Miles & Memories</p>
      </footer>

    </div>
  );
}

export default App;
