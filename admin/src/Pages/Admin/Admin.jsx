/* eslint-disable no-unused-vars */
import React from "react";
import "./Admin.css";

import { Route, Routes } from "react-router-dom";

import Sidebar from "../../Components/Sidebar/Sidebar";
import AddProduct from "../../Components/AddProduct/AddProduct";
import ListProduct from "../../Components/ListProduct/ListProduct";
import UserList from '../../Components/UserList/UserList'
import Dashboard from "../../Components/Dashboard/Dashboard";
import UpdateProduct from "../../Components/UpdateProduct/UpdateProduct";

const Admin = () => {

  return (
    <div className="admin">
      <Sidebar/>
      <Routes>
        <Route path="/" element={<Dashboard/>} />
        <Route path="/addproduct" element={<AddProduct/>} />
        <Route path="/listproduct" element={<ListProduct/>} />
        <Route path="/UserList" element={<UserList/>} />
        <Route path="/updateproduct/:id" element={<UpdateProduct/>} />
      </Routes>
    </div>
  );
};

export default Admin;
