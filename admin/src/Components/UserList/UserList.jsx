// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from "react";
import './UserList.css'
import cross_icon from '../Assets/cross_icon.png'

const ListProduct = () => {
  const [users, setUsers] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('http://localhost:4000/getUsers');
        if (!response.ok) {
          throw new Error('Failed to fetch users');
        }
        const data = await response.json();
        setUsers(data);
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };

    fetchUsers();
  }, []);

  const removeUser = async (email) => {
    try {
      await fetch('http://localhost:4000/removeuser', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });
      setUsers(prevUsers => prevUsers.filter(user => user.email !== email));
    } catch (error) {
      console.error('Error removing user:', error);
    }
  };

  const updateUser = async (email) => {
    try {
        const response = await fetch('http://localhost:4000/updateuser', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, name: newName }),
        });
        const data = await response.json();
        if (data.success) {
            setUsers(users.map(u => u.email === email ? { ...u, name: newName } : u));
            setEditUser(null);
            alert("User updated successfully");
        } else {
            alert("Failed to update user");
        }
    } catch (error) {
        console.error('Error updating user:', error);
    }
  };

  return (
    <div className="userproduct">
      <h1>All Users List</h1>
      <div className="userproduct-format-main">
        <p>name</p>
        <p>email</p>
        <p>date</p>
      </div>
      <div className="userproduct-allproducts">
        <hr />
        {users.map((user) => (
          <div key={user.id}>
            <div className="userproduct-format-main userproduct-format">
              {editUser === user.email ? (
                  <input 
                    type="text" 
                    value={newName} 
                    onChange={(e) => setNewName(e.target.value)} 
                    className="userlist-edit-input"
                  />
              ) : (
                  <p>{user.name}</p>
              )}
              <p>{user.email}</p>
              <p>{user.date}</p>
              <div className="userlist-actions">
                  {editUser === user.email ? (
                      <button className="userlist-save-btn" onClick={() => updateUser(user.email)}>Save</button>
                  ) : (
                      <button className="userlist-edit-btn" onClick={() => { setEditUser(user.email); setNewName(user.name); }}>
                          <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                      </button>
                  )}
                  <img className="listproduct-remove-icon" onClick={() => removeUser(user.email)} src={cross_icon} alt="" />
              </div>
            </div>
            <hr />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ListProduct;
