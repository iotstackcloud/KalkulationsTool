import { useState, useCallback } from 'react';
import { useUploadArticles, useImportArticles } from '@/hooks/useArticles';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { calcEk } from '@/lib/calculations';
import { formatEUR } from '@/lib/formatting';
import { X, FileSpreadsheet } from 'lucide-react';
import type { UploadPreview } from '@/types';

interface Props {
  onClose: () => void;
}

export default function ArticleImport({ onClose }: Props) {
  const uploadMutation = useUploadArticles();
  const importMutation = useImportArticles();
  const [preview, setPreview] = useState<UploadPreview | null>(null);
  const [colArticle, setColArticle] = useState(0);
  const [colDescription, setColDescription] = useState(1);
  const [colPrice, setColPrice] = useState(2);
  const [discount, setDiscount] = useState(0);
  const [additionalDiscount, setAdditionalDiscount] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    try {
      const result = await uploadMutation.mutateAsync(file);
      setPreview(result);
      // Auto-detect columns if possible
      const cols = (result.columns as string[]).map((c: string) => c?.toLowerCase() || '');
      const artIdx = cols.findIndex(c => c.includes('artikel') || c.includes('article') || c.includes('art'));
      const descIdx = cols.findIndex(c => c.includes('beschreib') || c.includes('description') || c.includes('bez'));
      const priceIdx = cols.findIndex(c => c.includes('preis') || c.includes('price') || c.includes('liste'));
      if (artIdx >= 0) setColArticle(artIdx);
      if (descIdx >= 0) setColDescription(descIdx);
      if (priceIdx >= 0) setColPrice(priceIdx);
    } catch (e: any) {
      alert(e.message);
    }
  }, [uploadMutation]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleImport = async () => {
    if (!preview) return;
    try {
      const result = await importMutation.mutateAsync({
        filepath: preview.filepath,
        col_article: colArticle,
        col_description: colDescription,
        col_price: colPrice,
        discount_percent: discount,
        additional_discount_percent: additionalDiscount,
      });
      alert(`${result.imported} Artikel importiert, ${result.updated} aktualisiert.`);
      onClose();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Artikel aus Excel importieren</CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {!preview ? (
          <div
            className={`border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors
              ${dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = '.xlsx,.xls';
              input.onchange = (e) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (file) handleFile(file);
              };
              input.click();
            }}
          >
            <FileSpreadsheet className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Excel-Datei hier ablegen oder klicken zum Auswählen
            </p>
            <p className="text-xs text-muted-foreground mt-1">.xlsx oder .xls</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Datei: {preview.filename}</p>

            {/* Rabatt-Felder */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Grundrabatt (%)</Label>
                <Input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  min={0} max={100}
                />
                <p className="text-xs text-muted-foreground mt-1">Wird auf den Listenpreis angewendet</p>
              </div>
              <div>
                <Label>Objektrabatt / Zusatzrabatt (%)</Label>
                <Input
                  type="number"
                  value={additionalDiscount}
                  onChange={(e) => setAdditionalDiscount(Number(e.target.value))}
                  min={0} max={100}
                />
                <p className="text-xs text-muted-foreground mt-1">Wird auf den bereits rabattierten Preis angewendet</p>
              </div>
            </div>

            {/* Spalten-Mapping */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Spalte: Artikelnummer</Label>
                <Select value={String(colArticle)} onValueChange={(v) => setColArticle(Number(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {preview.columns.map((col, i) => (
                      <SelectItem key={i} value={String(i)}>{col}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Spalte: Beschreibung</Label>
                <Select value={String(colDescription)} onValueChange={(v) => setColDescription(Number(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {preview.columns.map((col, i) => (
                      <SelectItem key={i} value={String(i)}>{col}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Spalte: Listenpreis</Label>
                <Select value={String(colPrice)} onValueChange={(v) => setColPrice(Number(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {preview.columns.map((col, i) => (
                      <SelectItem key={i} value={String(i)}>{col}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Berechnungs-Vorschau */}
            {(discount > 0 || additionalDiscount > 0) && (
              <div className="bg-muted/50 rounded-md p-3 text-sm">
                <p className="font-medium mb-1">EK-Berechnung:</p>
                <p className="text-muted-foreground">
                  Listenpreis
                  {discount > 0 && <> &times; {(100 - discount).toFixed(0)}% (Grundrabatt {discount}%)</>}
                  {additionalDiscount > 0 && <> &times; {(100 - additionalDiscount).toFixed(0)}% (Objektrabatt {additionalDiscount}%)</>}
                </p>
              </div>
            )}

            {/* Tabellen-Vorschau */}
            <div>
              <h4 className="text-sm font-medium mb-2">Vorschau (erste 5 Zeilen)</h4>
              <div className="overflow-x-auto border rounded-md">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted">
                      {preview.columns.map((col, i) => (
                        <th key={i} className="px-3 py-2 text-left font-medium">
                          {col}
                          {i === colArticle && <span className="ml-1 text-primary text-xs">(Art.Nr.)</span>}
                          {i === colDescription && <span className="ml-1 text-primary text-xs">(Beschr.)</span>}
                          {i === colPrice && <span className="ml-1 text-primary text-xs">(Listenpr.)</span>}
                        </th>
                      ))}
                      <th className="px-3 py-2 text-left font-medium text-primary">EK (berechnet)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row, ri) => (
                      <tr key={ri} className="border-t">
                        {row.map((cell, ci) => (
                          <td key={ci} className="px-3 py-2">
                            {ci === colPrice && cell != null ? formatEUR(Number(cell)) : (cell ?? '')}
                          </td>
                        ))}
                        <td className="px-3 py-2 font-medium text-primary">
                          {row[colPrice] != null
                            ? formatEUR(calcEk(Number(row[colPrice]), discount, additionalDiscount))
                            : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </CardContent>
      {preview && (
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPreview(null)}>Zurück</Button>
          <Button onClick={handleImport} disabled={importMutation.isPending}>
            {importMutation.isPending ? 'Importiere...' : 'Importieren'}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
