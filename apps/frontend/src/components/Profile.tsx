import { useState } from 'react';
import { X, LogOut, User, Mail, Phone, MapPin } from 'lucide-react';
import type { UserData } from './Landing';

interface ProfileProps {
  user: UserData;
  onClose: () => void;
  onLogout: () => void;
}

export function Profile({ user, onClose, onLogout }: ProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState(user);

  function handleSave() {
    localStorage.setItem('lectureai_user', JSON.stringify(editedUser));
    setIsEditing(false);
  }

  return (
    <div className="profile-overlay" onClick={onClose}>
      <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="profile-header">
          <h2>My Profile</h2>
          <button className="profile-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="profile-content">
          {!isEditing ? (
            <div className="profile-view">
              <div className="profile-field">
                <div className="field-icon">
                  <User size={20} />
                </div>
                <div className="field-content">
                  <label>Full Name</label>
                  <p>{user.name}</p>
                </div>
              </div>

              <div className="profile-field">
                <div className="field-icon">
                  <Mail size={20} />
                </div>
                <div className="field-content">
                  <label>Email</label>
                  <p>{user.email}</p>
                </div>
              </div>

              <div className="profile-field">
                <div className="field-icon">
                  <Phone size={20} />
                </div>
                <div className="field-content">
                  <label>Mobile Number</label>
                  <p>{user.mobile || 'Not provided'}</p>
                </div>
              </div>

              <div className="profile-field">
                <div className="field-icon">
                  <MapPin size={20} />
                </div>
                <div className="field-content">
                  <label>Address</label>
                  <p>{user.address || 'Not provided'}</p>
                </div>
              </div>

              <div className="profile-actions">
                <button className="profile-btn secondary" onClick={() => setIsEditing(true)}>
                  Edit Profile
                </button>
                <button className="profile-btn danger" onClick={onLogout}>
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <div className="profile-edit">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  value={editedUser.name}
                  onChange={(e) => setEditedUser({ ...editedUser, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={editedUser.email}
                  onChange={(e) => setEditedUser({ ...editedUser, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <input
                  type="tel"
                  value={editedUser.mobile}
                  onChange={(e) => setEditedUser({ ...editedUser, mobile: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Address</label>
                <input
                  type="text"
                  value={editedUser.address}
                  onChange={(e) => setEditedUser({ ...editedUser, address: e.target.value })}
                />
              </div>

              <div className="profile-actions">
                <button className="profile-btn secondary" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
                <button className="profile-btn primary" onClick={handleSave}>
                  Save Changes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
