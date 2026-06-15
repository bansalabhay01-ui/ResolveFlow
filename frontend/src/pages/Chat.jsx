import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import { ArrowLeft, Send, Clock, User, CheckCircle2 } from 'lucide-react';
import API_URL from '../config';

const Chat = () => {
  const { id: ticketId } = useParams();
  const [currentUser, setCurrentUser] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  // 1. Initial Authentication & REST Data Fetching
  useEffect(() => {
    const userString = localStorage.getItem('user');
    if (!userString) {
      navigate('/login');
      return;
    }
    const user = JSON.parse(userString);
    setCurrentUser(user);

    const loadData = async () => {
      try {
        // Fetch Ticket Details
        const ticketRes = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        const ticketData = await ticketRes.json();
        if (!ticketRes.ok) throw new Error(ticketData.message);
        setTicket(ticketData);

        // Fetch Message History
        const messagesRes = await fetch(`${API_URL}/api/tickets/${ticketId}/messages`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        const messagesData = await messagesRes.json();
        if (!messagesRes.ok) throw new Error(messagesData.message);
        setMessages(messagesData);
      } catch (err) {
        alert('Error loading chat: ' + err.message);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [ticketId, navigate]);

  // 2. WebSockets / Socket.io Event Handling
  useEffect(() => {
    if (!currentUser) return;

    // Establish socket connection to backend
    socketRef.current = io(API_URL);

    socketRef.current.on('connect', () => {
      setSocketConnected(true);
      // Join the dedicated room for this specific ticket ID
      socketRef.current.emit('joinTicket', ticketId);
    });

    // Listen for incoming messages from the room
    socketRef.current.on('messageReceived', (newMessage) => {
      // Append new message to local state
      setMessages((prev) => {
        // Prevent duplicate append if sender is current user (since DB might emit back)
        if (prev.some((m) => m._id === newMessage._id)) return prev;
        return [...prev, newMessage];
      });
    });

    // Cleanup: Disconnect socket when component unmounts
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [currentUser, ticketId]);

  // 3. Scroll to Bottom of chat history
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !socketConnected) return;

    // Emit socket event to backend
    socketRef.current.emit('sendMessage', {
      ticketId,
      senderId: currentUser._id,
      text: text.trim(),
    });

    setText('');
  };

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return <div style={styles.centerSpinner}>Loading support workspace chat...</div>;
  }

  return (
    <div style={styles.chatPage} className="fade-in">
      {/* 🚀 CHAT HEADER */}
      <header style={styles.header}>
        <div style={styles.headerContainer}>
          <div style={styles.leftGroup}>
            <button style={styles.backBtn} onClick={() => navigate('/')}>
              <ArrowLeft size={20} />
            </button>
            
            {ticket && (
              <div style={styles.ticketDetails}>
                <div style={styles.ticketTitleRow}>
                  <h2 style={styles.ticketTitle}>{ticket.title}</h2>
                  <span className={`badge badge-${ticket.status}`}>{ticket.status}</span>
                </div>
                <p style={styles.ticketMeta}>
                  Ticket Ref: #{ticket._id.substring(18)} • Submitter: {ticket.user?.name}
                </p>
              </div>
            )}
          </div>

          <div style={styles.connectionStatus}>
            <div style={{
              ...styles.statusIndicator,
              backgroundColor: socketConnected ? 'var(--success)' : 'var(--danger)'
            }} />
            <span style={styles.statusText}>
              {socketConnected ? 'Live Connection Active' : 'Disconnected'}
            </span>
          </div>
        </div>
      </header>

      {/* 💬 CHAT MESSAGES WINDOW */}
      <div style={styles.messagesContainer}>
        <div style={styles.messagesWrapper}>
          
          {/* Default Ticket info box */}
          {ticket && (
            <div style={styles.ticketInfoCard}>
              <h4 style={{ fontWeight: '700', marginBottom: '0.5rem' }}>🎫 Ticket Details</h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{ticket.description}</p>
              <div style={styles.infoBadgeRow}>
                <span className={`badge badge-${ticket.priority}`}>Priority: {ticket.priority}</span>
                {ticket.assignedTo ? (
                  <span style={styles.assignedToText}>
                    Agent Assigned: <strong>{ticket.assignedTo.name}</strong>
                  </span>
                ) : (
                  <span style={styles.unassignedText}>Waiting for support agent assignment...</span>
                )}
              </div>
            </div>
          )}

          {/* List messages */}
          {messages.map((msg) => {
            const isMe = msg.sender._id === currentUser._id;
            return (
              <div key={msg._id} style={{
                ...styles.messageRow,
                justifyContent: isMe ? 'flex-end' : 'flex-start'
              }}>
                <div style={{
                  ...styles.messageBubble,
                  backgroundColor: isMe ? 'var(--accent-primary)' : 'rgba(255,255,255,0.04)',
                  borderBottomRightRadius: isMe ? '2px' : '12px',
                  borderBottomLeftRadius: isMe ? '12px' : '2px',
                }}>
                  {!isMe && <span style={styles.senderName}>{msg.sender.name}</span>}
                  <p style={styles.messageText}>{msg.text}</p>
                  <span style={{
                    ...styles.messageTime,
                    color: isMe ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)'
                  }}>
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ⌨️ INPUT FORM PANEL */}
      <div style={styles.inputPanel}>
        <div style={styles.inputContainer}>
          <form onSubmit={handleSendMessage} style={styles.chatForm}>
            <input
              type="text"
              className="form-input"
              placeholder={socketConnected ? "Type your message here..." : "Connecting to server..."}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={!socketConnected}
              style={styles.chatInput}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!text.trim() || !socketConnected}
              style={styles.sendBtn}
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const styles = {
  chatPage: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
  },
  centerSpinner: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    color: 'var(--text-muted)',
  },
  header: {
    height: '4.5rem',
    background: 'rgba(17, 24, 39, 0.8)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  headerContainer: {
    width: '100%',
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '0 1.5rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  backBtn: {
    background: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    color: 'var(--text-main)',
    cursor: 'pointer',
    width: '2.25rem',
    height: '2.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.2s',
  },
  ticketDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.125rem',
  },
  ticketTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  ticketTitle: {
    fontSize: '1.125rem',
    fontWeight: '700',
    color: '#ffffff',
  },
  ticketMeta: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
  connectionStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-color)',
    padding: '0.375rem 0.75rem',
    borderRadius: '8px',
  },
  statusIndicator: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  statusText: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: 'var(--text-muted)',
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '1.5rem 0',
  },
  messagesWrapper: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '0 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  ticketInfoCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    border: '1px dashed var(--border-color)',
    borderRadius: '12px',
    padding: '1.25rem',
    marginBottom: '1rem',
  },
  infoBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginTop: '0.75rem',
    fontSize: '0.8rem',
  },
  assignedToText: {
    color: '#a5b4fc',
  },
  unassignedText: {
    color: 'var(--warning)',
    fontSize: '0.75rem',
    fontWeight: '500',
  },
  messageRow: {
    display: 'flex',
    width: '100%',
  },
  messageBubble: {
    maxWidth: '75%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    border: '1px solid rgba(255,255,255,0.02)',
  },
  senderName: {
    fontSize: '0.675rem',
    fontWeight: '800',
    color: 'var(--accent-secondary)',
    letterSpacing: '0.02em',
  },
  messageText: {
    fontSize: '0.9rem',
    lineHeight: '1.4',
    wordBreak: 'break-word',
  },
  messageTime: {
    fontSize: '0.625rem',
    alignSelf: 'flex-end',
  },
  inputPanel: {
    background: 'rgba(11, 15, 25, 0.95)',
    backdropFilter: 'blur(8px)',
    borderTop: '1px solid var(--border-color)',
    padding: '1rem 0',
  },
  inputContainer: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '0 1.5rem',
  },
  chatForm: {
    display: 'flex',
    gap: '0.75rem',
  },
  chatInput: {
    flex: 1,
    height: '2.5rem',
  },
  sendBtn: {
    width: '2.5rem',
    height: '2.5rem',
    borderRadius: '8px',
    padding: 0,
  },
};

export default Chat;
