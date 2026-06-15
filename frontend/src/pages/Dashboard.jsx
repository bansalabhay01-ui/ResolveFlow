import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, PlusCircle, Shield, Clock, CheckCircle2, User, MessageSquare, Trash2, ListFilter } from 'lucide-react';
import API_URL from '../config';

const Dashboard = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Submit Ticket Form States (for Employees)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  // Load User and Tickets
  useEffect(() => {
    const userString = localStorage.getItem('user');
    if (!userString) {
      navigate('/login');
      return;
    }
    const user = JSON.parse(userString);
    setCurrentUser(user);
    fetchTickets(user.token);
  }, [navigate]);

  const fetchTickets = async (token) => {
    try {
      const res = await fetch(`${API_URL}/api/tickets`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setTickets(data);
    } catch (err) {
      setError('Failed to load tickets: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Submit Ticket (Employee Action)
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!title || !description) return;
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentUser.token}`,
        },
        body: JSON.stringify({ title, description, priority }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      // Reset form & prepend the new ticket to lists
      setTitle('');
      setDescription('');
      setPriority('medium');
      setTickets([data, ...tickets]);
    } catch (err) {
      setError('Failed to create ticket: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Assign Ticket to Self (Agent/Admin Action)
  const handleAssignToMe = async (ticketId) => {
    try {
      const res = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentUser.token}`,
        },
        body: JSON.stringify({ assignedTo: currentUser._id, status: 'in-progress' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      // Update local state ticket list item
      setTickets(tickets.map((t) => (t._id === ticketId ? data : t)));
    } catch (err) {
      alert(err.message);
    }
  };

  // Update Status (Agent/Admin Action)
  const handleUpdateStatus = async (ticketId, status) => {
    try {
      const res = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentUser.token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setTickets(tickets.map((t) => (t._id === ticketId ? data : t)));
    } catch (err) {
      alert(err.message);
    }
  };

  // Delete Ticket (Admin Action Only)
  const handleDeleteTicket = async (ticketId) => {
    if (!window.confirm('Are you sure you want to delete this ticket permanently?')) return;

    try {
      const res = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${currentUser.token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setTickets(tickets.filter((t) => t._id !== ticketId));
    } catch (err) {
      alert(err.message);
    }
  };

  if (!currentUser) return null;

  // Compute Metrics (for Dashboard Admin view)
  const openCount = tickets.filter((t) => t.status === 'open').length;
  const inProgressCount = tickets.filter((t) => t.status === 'in-progress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved').length;

  return (
    <div className="fade-in">
      {/* 🚀 NAVBAR */}
      <nav style={styles.navbar}>
        <div style={styles.navContainer}>
          <div style={styles.logoGroup} onClick={() => fetchTickets(currentUser.token)}>
            <div style={styles.navLogo}>RF</div>
            <span style={styles.navTitle}>ResolveFlow</span>
          </div>

          <div style={styles.userProfile}>
            <div style={styles.userInfo}>
              <span style={styles.userName}>{currentUser.name}</span>
              <span style={styles.userRoleBadge}>{currentUser.role.toUpperCase()}</span>
            </div>
            <button style={styles.logoutBtn} onClick={handleLogout} title="Log Out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </nav>

      {/* 📊 CORE DASHBOARD VIEW */}
      <main className="container" style={styles.mainContent}>
        {error && (
          <div style={styles.errorBanner} className="fade-in">
            {error}
          </div>
        )}

        <div style={styles.dashboardGrid}>
          {/* LEFT COLUMN: Actions & Metrics */}
          <div style={styles.sidebarColumn}>
            {currentUser.role === 'employee' ? (
              /* Submitting ticket form for employees */
              <div className="card slide-up">
                <h3 style={styles.sectionTitle}>
                  <PlusCircle size={20} color="var(--accent-primary)" /> Submit Support Ticket
                </h3>
                <form onSubmit={handleCreateTicket} style={{ marginTop: '1.5rem' }}>
                  <div className="input-group">
                    <label className="input-label">Issue Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., VPN login fails after update"
                      className="form-input"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Detailed Description</label>
                    <textarea
                      required
                      placeholder="Please explain the error, including screenshots or steps to reproduce..."
                      className="form-input"
                      rows="5"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      style={{ resize: 'vertical', minHeight: '120px' }}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Priority Level</label>
                    <select
                      className="form-select"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      <option value="low">Low (Standard Request)</option>
                      <option value="medium">Medium (Needs Attention)</option>
                      <option value="high">High (Blocks Work!)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: '0.75rem', height: '2.5rem' }}
                  >
                    {submitting ? 'Submitting...' : 'Create Ticket'}
                  </button>
                </form>
              </div>
            ) : (
              /* Metrics summary for agents and admins */
              <div style={styles.metricsContainer} className="slide-up">
                <div className="card" style={styles.metricCard}>
                  <Shield size={24} color="#818cf8" />
                  <div>
                    <h4 style={styles.metricLabel}>Open Tickets</h4>
                    <p style={styles.metricValue}>{openCount}</p>
                  </div>
                </div>

                <div className="card" style={styles.metricCard}>
                  <Clock size={24} color="#fbbf24" />
                  <div>
                    <h4 style={styles.metricLabel}>In Progress</h4>
                    <p style={styles.metricValue}>{inProgressCount}</p>
                  </div>
                </div>

                <div className="card" style={styles.metricCard}>
                  <CheckCircle2 size={24} color="#34d399" />
                  <div>
                    <h4 style={styles.metricLabel}>Resolved</h4>
                    <p style={styles.metricValue}>{resolvedCount}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Ticket Lists */}
          <div style={styles.listColumn}>
            <div className="card slide-up" style={{ padding: '1.5rem' }}>
              <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                <h3 style={styles.sectionTitle}>
                  <ListFilter size={20} color="var(--accent-secondary)" /> 
                  {currentUser.role === 'employee' ? 'My Support Tickets' : 'Workspace Tickets Log'}
                </h3>
                <span style={styles.ticketCount}>{tickets.length} ticket(s)</span>
              </div>

              {loading ? (
                <div style={styles.loadingState}>Loading tickets...</div>
              ) : tickets.length === 0 ? (
                <div style={styles.emptyState}>
                  <p>No support tickets found.</p>
                  {currentUser.role === 'employee' && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Use the form on the left to submit your first issue.</p>}
                </div>
              ) : (
                <div style={styles.ticketsStack}>
                  {tickets.map((ticket) => (
                    <div key={ticket._id} style={styles.ticketItem}>
                      <div style={styles.ticketHeader}>
                        <div style={styles.ticketTitleGroup}>
                          <h4 style={styles.ticketTitle}>{ticket.title}</h4>
                          <div style={styles.badgeRow}>
                            <span className={`badge badge-${ticket.status}`}>
                              {ticket.status}
                            </span>
                            <span className={`badge badge-${ticket.priority}`}>
                              {ticket.priority} priority
                            </span>
                          </div>
                        </div>
                        {currentUser.role === 'admin' && (
                          <button
                            style={styles.deleteBtn}
                            onClick={() => handleDeleteTicket(ticket._id)}
                            title="Delete Ticket"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      <p style={styles.ticketDesc}>{ticket.description}</p>

                      <div style={styles.ticketFooter} className="flex-between">
                        {/* Submitter details (visible to agents/admins) */}
                        <div style={styles.footerDetails}>
                          <div style={styles.detailRow}>
                            <User size={14} color="var(--text-muted)" />
                            <span>
                              {currentUser.role === 'employee' 
                                ? 'Submitted by you' 
                                : `From: ${ticket.user?.name || 'Deleted User'}`}
                            </span>
                          </div>
                          
                          <div style={styles.detailRow}>
                            <Shield size={14} color="var(--text-muted)" />
                            <span>
                              {ticket.assignedTo 
                                ? `Assigned to: ${ticket.assignedTo.name}` 
                                : 'Unassigned'}
                            </span>
                          </div>
                        </div>

                        {/* Interactive support actions */}
                        <div style={styles.actionButtonGroup}>
                          {currentUser.role !== 'employee' && !ticket.assignedTo && (
                            <button
                              className="btn btn-secondary"
                              style={styles.actionBtn}
                              onClick={() => handleAssignToMe(ticket._id)}
                            >
                              Assign to Me
                            </button>
                          )}

                          {currentUser.role !== 'employee' && ticket.assignedTo?._id === currentUser._id && ticket.status !== 'resolved' && (
                            <button
                              className="btn btn-secondary"
                              style={{ ...styles.actionBtn, borderColor: 'var(--success)', color: 'var(--success)' }}
                              onClick={() => handleUpdateStatus(ticket._id, 'resolved')}
                            >
                              Resolve Issue
                            </button>
                          )}

                          <button
                            className="btn btn-primary"
                            style={styles.chatBtn}
                            onClick={() => navigate(`/ticket/${ticket._id}`)}
                          >
                            <MessageSquare size={16} /> Live Chat
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const styles = {
  navbar: {
    height: '4rem',
    background: 'rgba(17, 24, 39, 0.8)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid var(--border-color)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  navContainer: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 1.5rem',
    height: '100%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    cursor: 'pointer',
  },
  navLogo: {
    width: '2.25rem',
    height: '2.25rem',
    borderRadius: '8px',
    backgroundColor: 'var(--accent-primary)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '800',
    fontSize: '1rem',
    boxShadow: 'var(--glow-effect)',
  },
  navTitle: {
    fontWeight: '800',
    fontSize: '1.25rem',
    letterSpacing: '-0.03em',
  },
  userProfile: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  userInfo: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  userName: {
    fontWeight: '600',
    fontSize: '0.875rem',
  },
  userRoleBadge: {
    fontSize: '0.625rem',
    fontWeight: '800',
    color: 'var(--accent-secondary)',
    letterSpacing: '0.05em',
  },
  logoutBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    padding: '0.5rem',
    borderRadius: '6px',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
  },
  logoutBtn: {
    cursor: 'pointer',
    background: 'rgba(255,255,255,0.03)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    color: 'var(--text-muted)',
    padding: '0.5rem',
    display: 'flex',
    alignItems: 'center',
    transition: 'background 0.2s',
  },
  mainContent: {
    marginTop: '1rem',
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    color: '#f87171',
    borderRadius: '8px',
    padding: '1rem',
    marginBottom: '1.5rem',
  },
  dashboardGrid: {
    display: 'grid',
    gridTemplateColumns: '360px 1fr',
    gap: '1.5rem',
  },
  sidebarColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  metricsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  metricCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem',
    padding: '1.25rem 1.5rem',
  },
  metricLabel: {
    fontSize: '0.875rem',
    color: 'var(--text-muted)',
    fontWeight: '500',
  },
  metricValue: {
    fontSize: '1.75rem',
    fontWeight: '800',
    color: '#ffffff',
    lineHeight: '1.1',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1.125rem',
    fontWeight: '700',
  },
  ticketCount: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontWeight: '600',
    background: 'rgba(255,255,255,0.05)',
    padding: '0.25rem 0.625rem',
    borderRadius: '6px',
  },
  loadingState: {
    textAlign: 'center',
    padding: '3rem 0',
    color: 'var(--text-muted)',
  },
  emptyState: {
    textAlign: 'center',
    padding: '4rem 2rem',
    color: 'var(--text-muted)',
    border: '1px dashed var(--border-color)',
    borderRadius: '12px',
  },
  ticketsStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  ticketItem: {
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  ticketHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  ticketTitleGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.375rem',
  },
  ticketTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#ffffff',
  },
  badgeRow: {
    display: 'flex',
    gap: '0.5rem',
  },
  ticketDesc: {
    fontSize: '0.875rem',
    color: 'var(--text-muted)',
    whiteSpace: 'pre-wrap',
  },
  ticketFooter: {
    borderTop: '1px solid rgba(255,255,255,0.04)',
    paddingTop: '0.75rem',
    marginTop: '0.25rem',
    display: 'flex',
    flexDirection: 'row',
  },
  footerDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  detailRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
  actionButtonGroup: {
    display: 'flex',
    gap: '0.5rem',
  },
  actionBtn: {
    padding: '0.375rem 0.75rem',
    fontSize: '0.8rem',
    borderRadius: '6px',
    height: '2rem',
  },
  chatBtn: {
    padding: '0.375rem 0.875rem',
    fontSize: '0.8rem',
    borderRadius: '6px',
    height: '2rem',
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    cursor: 'pointer',
    padding: '0.375rem',
    borderRadius: '6px',
    transition: 'background 0.2s',
  },
};

// Responsive handling for smaller screen layouts
const styleResponsive = document.createElement('style');
styleResponsive.innerHTML = `
  @media (max-width: 768px) {
    div[style*="dashboardGrid"] {
      grid-template-columns: 1fr !important;
    }
  }
`;
document.head.appendChild(styleResponsive);

export default Dashboard;
