// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from "react"
import Navbar from "./Components/Navbar/Navbar"
import Admin from "./Pages/Admin/Admin"
import Footer from "./Components/Footer/Footer"
const App = () => {
  const [theme, setTheme] = useState('dark');

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return (
    <div className={`${theme}-theme app-container`}>
      <Navbar theme={theme} toggleTheme={toggleTheme}/>
      <Admin/>
      <Footer/>
    </div>
  )
}

export default App