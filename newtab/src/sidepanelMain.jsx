import React from 'react';
import ReactDOM from 'react-dom/client';
import BookmarksPanel from './components/sidepanel/BookmarksPanel.jsx';
import './output.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BookmarksPanel />
  </React.StrictMode>
);
