import { Container, Typography } from '@mui/material';
import { Route, Routes } from 'react-router-dom';

function HomePage() {
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1">
        QuoteDesk
      </Typography>
    </Container>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
    </Routes>
  );
}
