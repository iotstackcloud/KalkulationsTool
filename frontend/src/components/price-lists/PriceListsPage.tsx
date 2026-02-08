import { useState } from 'react';
import { usePriceLists, useDeletePriceList } from '@/hooks/usePriceLists';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Upload, Trash2, Eye } from 'lucide-react';
import PriceListImport from './PriceListImport';
import PriceListDetail from './PriceListDetail';

export default function PriceListsPage() {
  const { data: lists, isLoading } = usePriceLists();
  const deleteMutation = useDeletePriceList();
  const [showImport, setShowImport] = useState(false);
  const [viewId, setViewId] = useState<number | null>(null);

  if (viewId) {
    return <PriceListDetail id={viewId} onBack={() => setViewId(null)} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Preislisten</h1>
        <Button onClick={() => setShowImport(true)}>
          <Upload className="mr-2 h-4 w-4" />
          Preisliste importieren
        </Button>
      </div>

      {showImport && (
        <PriceListImport onClose={() => setShowImport(false)} />
      )}

      {isLoading ? (
        <p className="text-muted-foreground">Laden...</p>
      ) : (lists || []).length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Noch keine Preislisten importiert. Klicken Sie auf "Preisliste importieren" um zu beginnen.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {(lists || []).map((pl) => (
            <Card key={pl.id}>
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <div>
                  <CardTitle className="text-base">{pl.name}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {pl.filename} &middot; Grundrabatt: {pl.discount_percent}%
                    {pl.additional_discount_percent > 0 && ` + Zusatzrabatt: ${pl.additional_discount_percent}%`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{pl.item_count} Artikel</Badge>
                  <Button variant="outline" size="sm" onClick={() => setViewId(pl.id)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (confirm('Preisliste wirklich löschen?')) {
                        deleteMutation.mutate(pl.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
