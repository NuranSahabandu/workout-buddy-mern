import { Link } from 'react-router-dom'
import { useLogout } from '../hooks/useLogout'
import { useAuthContext } from '../hooks/useAuthContext'
import { useTheme } from '../hooks/useTheme'

const Navbar = () => {

    const { logout } = useLogout()
    const { user } = useAuthContext()
    const { theme, toggleTheme } = useTheme()

    const handleClick = () => {
        logout()
    }

    return (
        <header>
            <div className="container">
                <Link to='/'>
                    <h1>Workout Buddy</h1>
                </Link>
                <nav>
                    {user &&
                        <div>
                            <span>{user.name || user.email}</span>
                            <Link className="nav-btn-link" to='/chatbot'>FitBot</Link>
                            <Link className="nav-btn-link" to='/profile'>Profile</Link>
                            <button onClick={handleClick}>Log out</button>
                        </div>
                    }
                    {!user &&
                        <div>
                            <Link to='/login'>Login</Link>
                            <Link to='/signup'>Signup</Link>
                        </div>
                    }
                    <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
                        <span className="material-icons">
                            {theme === 'light' ? 'dark_mode' : 'light_mode'}
                        </span>
                    </button>
                </nav>
            </div>
        </header>
    )
}

export default Navbar