import ConstructionIcon from "@mui/icons-material/Construction";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export interface ComingSoonPageProps {
  title: string;
  description?: string;
}

/**
 * Placeholder view for upcoming Phase 9 admin dashboard sections.
 * @param props Section title and optional description copy.
 */
export function ComingSoonPage({ title, description }: ComingSoonPageProps) {
  return (
    <Card>
      <CardContent sx={{ py: 8, textAlign: "center" }}>
        <Stack spacing={1.5} sx={{ alignItems: "center" }}>
          <ConstructionIcon color="primary" sx={{ fontSize: 48 }} />
          <Typography variant="h5">{title}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
            {description ??
              "This dashboard section is scheduled for Phase 9 implementation."}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
