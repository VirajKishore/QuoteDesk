import { Button, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router-dom';

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <Paper sx={{ p: 4 }}>
      <Stack spacing={2}>
        <Typography variant="h5" component="h1">
          Lead Detail
        </Typography>
        <Typography color="text.secondary">Lead ID: {id}</Typography>
        <div>
          <Button variant="outlined" component={RouterLink} to="/">
            Back to Inbox
          </Button>
        </div>
      </Stack>
    </Paper>
  );
}
