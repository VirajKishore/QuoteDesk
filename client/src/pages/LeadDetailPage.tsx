import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  ApiError,
  createEstimate,
  draftQuoteWithAi,
  getLead,
  getServices,
} from '../api.ts';
import type { Estimate, Lead, Service } from '../types.ts';

interface DraftLineItem {
  serviceId: string;
  quantity: number;
}

function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [lead, setLead] = useState<Lead | null>(null);
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [draftOpen, setDraftOpen] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [lineItems, setLineItems] = useState<DraftLineItem[]>([]);
  const [replyMessage, setReplyMessage] = useState('');
  const [aiMeta, setAiMeta] = useState<{
    model: string;
    promptVersion: string;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(null);

    Promise.all([getLead(id), getServices()])
      .then(([leadData, serviceList]) => {
        if (!active) return;
        setLead(leadData.lead);
        setEstimates(leadData.estimates);
        setServices(serviceList);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load lead.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const serviceById = new Map(services.map((s) => [s._id, s]));

  const previewTotalCents = lineItems.reduce((sum, item) => {
    const service = serviceById.get(item.serviceId);
    if (!service) return sum;
    return sum + service.unitPriceCents * item.quantity;
  }, 0);

  async function handleDraftWithAi() {
    if (!id) return;
    setDraftLoading(true);
    setDraftError(null);
    setAiUnavailable(false);
    setSaveError(null);

    try {
      const result = await draftQuoteWithAi(id);
      setSummary(result.draft.summary);
      setLineItems(result.draft.lineItems);
      setReplyMessage(result.draft.replyMessage);
      setAiMeta({
        model: result.model,
        promptVersion: result.promptVersion,
      });
      setDraftOpen(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setAiUnavailable(true);
        setSummary(null);
        setAiMeta(null);
        setDraftOpen(true);
      } else {
        setDraftError(
          err instanceof Error ? err.message : 'Failed to generate AI draft.',
        );
      }
    } finally {
      setDraftLoading(false);
    }
  }

  function handleQuantityChange(index: number, rawValue: string) {
    const parsed = Number.parseInt(rawValue, 10);
    const nextQty = Number.isNaN(parsed)
      ? 1
      : Math.min(100, Math.max(1, parsed));
    setLineItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, quantity: nextQty } : item,
      ),
    );
  }

  function handleRemoveItem(index: number) {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  }

  function handleAddService(serviceId: string) {
    if (!serviceId) return;
    setLineItems((prev) => [...prev, { serviceId, quantity: 1 }]);
  }

  async function handleCopyReply(text: string, targetId: string) {
    await navigator.clipboard?.writeText(text);
    setCopiedId(targetId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleApproveEstimate() {
    if (!id) return;
    setSaveError(null);
    setSaving(true);

    try {
      const saved = await createEstimate(id, {
        lineItems: lineItems.map((item) => ({
          serviceId: item.serviceId,
          quantity: item.quantity,
        })),
        replyMessage: replyMessage.trim(),
        ...(aiMeta ? { aiDraft: aiMeta } : {}),
      });
      setEstimates((prev) => [saved, ...prev]);
      setLead((prev) => (prev ? { ...prev, status: 'quoted' } : prev));
      setDraftOpen(false);
      setAiUnavailable(false);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save estimate.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (loadError || !lead) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{loadError ?? 'Lead not found.'}</Alert>
        <div>
          <Button variant="outlined" component={RouterLink} to="/">
            Back to Inbox
          </Button>
        </div>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <div>
        <Button variant="text" component={RouterLink} to="/">
          ← Back to Inbox
        </Button>
      </div>

      <Paper sx={{ p: 3 }}>
        <Stack spacing={1.5}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography variant="h5" component="h1">
              {lead.name}
            </Typography>
            <Chip
              label={lead.status === 'quoted' ? 'Quoted' : 'New'}
              color={lead.status === 'quoted' ? 'success' : 'primary'}
            />
          </Box>
          <Typography variant="body2" color="text.secondary">
            {lead.email} · Received {new Date(lead.createdAt).toLocaleString()}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-wrap', pt: 1 }}>
            {lead.message}
          </Typography>
          <Box sx={{ pt: 1 }}>
            <Button
              variant="contained"
              onClick={handleDraftWithAi}
              disabled={draftLoading}
            >
              {draftLoading ? 'Drafting quote...' : 'Draft quote with AI'}
            </Button>
          </Box>
          {draftError && <Alert severity="error">{draftError}</Alert>}
        </Stack>
      </Paper>

      {aiUnavailable && (
        <Alert severity="warning">
          AI is unavailable right now. You can build the quote manually using
          the Add service dropdown below.
        </Alert>
      )}

      {draftOpen && (
        <Paper sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Typography variant="h6">Quote Draft</Typography>

            {summary && (
              <Typography variant="body2" color="text.secondary">
                {summary}
              </Typography>
            )}

            {lineItems.length > 0 && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Service</TableCell>
                    <TableCell width={110}>Quantity</TableCell>
                    <TableCell align="right">Line Total</TableCell>
                    <TableCell align="right" width={90} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lineItems.map((item, index) => {
                    const service = serviceById.get(item.serviceId);
                    const lineTotal = service
                      ? service.unitPriceCents * item.quantity
                      : 0;
                    return (
                      <TableRow key={`${item.serviceId}-${index}`}>
                        <TableCell>
                          {service?.name ?? item.serviceId}
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            size="small"
                            value={item.quantity}
                            onChange={(e) =>
                              handleQuantityChange(index, e.target.value)
                            }
                            slotProps={{
                              htmlInput: {
                                min: 1,
                                max: 100,
                                'aria-label': `Quantity for ${service?.name ?? item.serviceId}`,
                              },
                            }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          {formatCents(lineTotal)}
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            color="error"
                            onClick={() => handleRemoveItem(index)}
                          >
                            Remove
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}

            <FormControl size="small" sx={{ maxWidth: 320 }}>
              <InputLabel id="add-service-label">Add service</InputLabel>
              <Select
                labelId="add-service-label"
                label="Add service"
                value=""
                onChange={(e) => handleAddService(e.target.value)}
              >
                {services.map((service) => (
                  <MenuItem key={service._id} value={service._id}>
                    {service.name} ({formatCents(service.unitPriceCents)} /{' '}
                    {service.unit})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Typography variant="subtitle1" fontWeight={600}>
              Total: {formatCents(previewTotalCents)}
            </Typography>

            <TextField
              label="Reply message"
              multiline
              minRows={4}
              fullWidth
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
            />

            {saveError && <Alert severity="error">{saveError}</Alert>}

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                onClick={handleApproveEstimate}
                disabled={saving || !replyMessage.trim()}
              >
                {saving ? 'Saving...' : 'Approve estimate'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => handleCopyReply(replyMessage, 'draft')}
                disabled={!replyMessage.trim()}
              >
                {copiedId === 'draft' ? 'Copied!' : 'Copy reply'}
              </Button>
            </Box>

            {aiMeta && (
              <Typography variant="caption" color="text.secondary">
                Model: {aiMeta.model} · Prompt: {aiMeta.promptVersion}
              </Typography>
            )}
          </Stack>
        </Paper>
      )}

      {estimates.length > 0 && (
        <Stack spacing={2}>
          <Typography variant="h6">Saved Estimates</Typography>
          {estimates.map((estimate) => (
            <Paper key={estimate._id} sx={{ p: 3 }}>
              <Stack spacing={1.5}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={600}>
                    Total: {formatCents(estimate.totalCents)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(estimate.createdAt).toLocaleString()}
                  </Typography>
                </Box>
                <Divider />
                {estimate.lineItems.map((item, idx) => (
                  <Box
                    key={`${item.serviceId}-${idx}`}
                    sx={{ display: 'flex', justifyContent: 'space-between' }}
                  >
                    <Typography variant="body2">
                      {item.name} × {item.quantity}
                    </Typography>
                    <Typography variant="body2">
                      {formatCents(item.lineTotalCents)}
                    </Typography>
                  </Box>
                ))}
                <Divider />
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                  {estimate.replyMessage}
                </Typography>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() =>
                      handleCopyReply(estimate.replyMessage, estimate._id)
                    }
                  >
                    {copiedId === estimate._id ? 'Copied!' : 'Copy reply'}
                  </Button>
                  {estimate.aiDraft && (
                    <Typography variant="caption" color="text.secondary">
                      Model: {estimate.aiDraft.model} · Prompt:{' '}
                      {estimate.aiDraft.promptVersion}
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
