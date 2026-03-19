import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import { Link } from 'react-router-dom';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  ShoppingBag,
  Users,
  Package,
  DollarSign,
  ArrowUpRight,
  Clock,
  ShoppingCart
} from 'lucide-react';

function Dashboard() {
  const [allproducts, setAllProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    revenue: 0,
    ordersCount: 0,
    categoryData: []
  });

  const fetchInfo = async () => {
    try {
      const [productsRes, usersRes, ordersRes] = await Promise.all([
        fetch('http://localhost:4000/allproducts'),
        fetch('http://localhost:4000/getUsers'),
        fetch('http://localhost:4000/allorders')
      ]);
      const productsData = await productsRes.json();
      const usersData = await usersRes.json();
      const ordersData = await ordersRes.json();

      setAllProducts(productsData);
      setUsers(usersData);
      setOrders(ordersData);
      calculateStats(ordersData, productsData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const calculateStats = (ordersList, productsList) => {
    let revenue = 0;
    let totalItemsSold = 0;
    const categoryDataMap = {};

    ordersList.forEach(order => {
      revenue += (order.totalAmount || 0);

      if (order.items) {
        order.items.forEach(item => {
          totalItemsSold += item.quantity;
          const product = productsList.find(p => p.id === item.productId);
          const cat = product ? product.category : 'Other';
          categoryDataMap[cat] = (categoryDataMap[cat] || 0) + item.quantity;
        });
      }
    });

    const categoryData = Object.entries(categoryDataMap).map(([name, value]) => ({ name, value }));
    setStats({ revenue, ordersCount: ordersList.length, totalItemsSold, categoryData });
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetch('http://localhost:4000/updateorderstatus', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId, status: newStatus }),
      });
      const data = await response.json();
      if (data.success) {
        fetchInfo(); // Refresh orders to show updated status
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  useEffect(() => {
    fetchInfo();
  }, []);

  // Mock sales performance for visual trend
  const salesHistory = [
    { name: 'Mon', amount: 2400 },
    { name: 'Tue', amount: 1398 },
    { name: 'Wed', amount: 9800 },
    { name: 'Thu', amount: 3908 },
    { name: 'Fri', amount: 4800 },
    { name: 'Sat', amount: 3800 },
    { name: 'Sun', amount: 4300 },
  ];

  const COLORS = ['#00f3ff', '#0ea5e9', '#39ff14', '#ff5e00', '#ef4444'];

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Dashboard Overview</h1>
        <p><Clock size={16} /> Live Data: {new Date().toLocaleTimeString()}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon revenue">
            <DollarSign size={24} />
          </div>
          <div className="stat-info">
            <h3>Total Revenue</h3>
            <p className="stat-value">₹{stats.revenue.toLocaleString()}</p>
            <span className="stat-trend positive"><ArrowUpRight size={14} /> +12.5%</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orders">
            <ShoppingCart size={24} />
          </div>
          <div className="stat-info">
            <h3>Total Orders</h3>
            <p className="stat-value">{stats.ordersCount}</p>
            <span className="stat-trend positive"><ArrowUpRight size={14} /> +5.2%</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon products">
            <Package size={24} />
          </div>
          <div className="stat-info">
            <h3>Products</h3>
            <p className="stat-value">{allproducts.length}</p>
            <Link to="/listproduct" className="stat-link">View all</Link>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon users">
            <Users size={24} />
          </div>
          <div className="stat-info">
            <h3>Total Users</h3>
            <p className="stat-value">{users.length}</p>
            <Link to="/UserList" className="stat-link">Manage users</Link>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-container main-chart">
          <div className="chart-header">
            <h3>Sales Performance</h3>
            <div className="chart-actions">
              <span className="active">Weekly</span>
              <span>Monthly</span>
            </div>
          </div>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={salesHistory}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00f3ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00f3ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(17,17,17,0.8)', border: '1px solid var(--border-color)', borderRadius: '8px', backdropFilter: 'blur(10px)' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="amount" stroke="#00f3ff" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-container side-chart">
          <h3>Category Distribution</h3>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.categoryData.length > 0 ? stats.categoryData : [{ name: 'No Data', value: 1 }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                  {stats.categoryData.length === 0 && <Cell fill="rgba(255,255,255,0.1)" />}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(17,17,17,0.8)', border: '1px solid var(--border-color)', borderRadius: '8px', backdropFilter: 'blur(10px)' }}
                />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="recent-activity">
        <div className="activity-header">
          <h3>Recent Orders</h3>
          <span>Real-time Tracking</span>
        </div>
        <div className="activity-list">
          {orders.slice(0, 6).map((order, index) => (
            <div key={index} className="activity-item order-item">
              <div className="activity-icon order-circle">
                <ShoppingCart size={18} />
              </div>
              <div className="activity-info">
                <h4>{order.userName}</h4>
                <p>{order.items?.map(i => i.name).join(', ')}</p>
                <span className="tracking-id-preview">{order.trackingId}</span>
              </div>
              <div className="activity-price">₹{order.totalAmount?.toLocaleString()}</div>
              <div className="activity-status">
                  <select 
                    className={`status-select-mini ${order.status?.toLowerCase().replace(/ /g, '-') || 'confirmed'}`}
                    value={order.status || 'Confirmed'}
                    onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                  </select>
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="no-data">No real orders found yet. Place a test order!</p>}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
