import { useState, useEffect } from 'react';
import { useSettings, useUpdateSetting } from '@/hooks/useSettings';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function SettingsPage() {
  const { data: settings } = useSettings();
  const updateSetting = useUpdateSetting();
  const [rate, setRate] = useState('');

  useEffect(() => {
    if (settings?.internal_hourly_rate) {
      setRate(settings.internal_hourly_rate);
    }
  }, [settings]);

  const handleSave = async () => {
    const parsed = parseFloat(rate);
    if (isNaN(parsed) || parsed < 0) return;
    await updateSetting.mutateAsync({ key: 'internal_hourly_rate', value: String(parsed) });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Einstellungen</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Interner Verrechnungssatz</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Der interne Verrechnungssatz wird zur Berechnung der internen Arbeitskosten und des
            Deckungsbeitrags verwendet. Er spiegelt die tatsächlichen Kosten pro Arbeitsstunde wider
            (z.B. Gehalt, Sozialabgaben, Gemeinkosten).
          </p>
          <div className="flex items-end gap-3">
            <div className="w-48">
              <Label htmlFor="rate">Verrechnungssatz (EUR/h)</Label>
              <Input
                id="rate"
                type="number"
                step="0.01"
                min="0"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
              />
            </div>
            <Button onClick={handleSave} disabled={updateSetting.isPending}>
              Speichern
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
