import { Container } from 'react-bootstrap';

import NavbarComponent from '../components/Navbar';

const LayoutComponent = (props) => {
    // eslint-disable-next-line react/prop-types
    const children = props.children;

    return (
        <>
            <NavbarComponent />
            
            <Container className="app-main">
                    { children }
            </Container>
        </>
    );
}

export default LayoutComponent;
