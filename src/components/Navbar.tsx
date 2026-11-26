import { Show, UserButton } from "@clerk/tanstack-react-start";
import { Link } from "@tanstack/react-router";

const Navbar = () => {
  return (
    <nav className="navbar">
      <div className="brand">
        <div className="mark">
          <div className="glyph"></div>
        </div>
        <Link to="/">
          <span>Skild</span>
        </Link>
      </div>

      <div className="actions">
        <Link to="/sign-in/$" className="btn-primary">
          Sign In
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
