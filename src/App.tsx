import { Callback } from './pages/Callback';
import { Home } from './pages/Home';

export function App() {
  const path = window.location.pathname;

  if (path === '/callback') {
    return <Callback />;
  }

  return <Home />;
}
