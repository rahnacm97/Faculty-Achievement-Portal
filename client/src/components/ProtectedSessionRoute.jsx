import { Navigate } from 'react-router-dom';
import { useFaculty } from '../context/FacultyContext';

export function ProtectedSessionRoute({ children }) {
  const { sessionToken } = useFaculty();

  if (!sessionToken) {
    return <Navigate to="/resume" replace />;
  }

  return children;
}

