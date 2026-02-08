import { useState } from 'react';
import { usePriceListItems } from '@/hooks/usePriceLists';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatEUR } from '@/lib/formatting';
import { ArrowLeft, Search } from 'lucide-react';

interface Props {
  id: number;
  onBack: () => void;
}

export default function PriceListDetail({ id, onBack }: Props) {
  const [search, setSearch] = useState('');
  const { data: items, isLoading } = usePriceListItems(id, search);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Preislisten-Artikel</h1>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Suche nach Artikelnummer oder Beschreibung..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Artikelnummer</TableHead>
                <TableHead>Beschreibung</TableHead>
                <TableHead className="text-right">Listenpreis</TableHead>
                <TableHead className="text-right">EK</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Laden...</TableCell>
                </TableRow>
              ) : (items || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Keine Artikel gefunden</TableCell>
                </TableRow>
              ) : (
                (items || []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono">{item.article_number}</TableCell>
                    <TableCell>{item.description}</TableCell>
                    <TableCell className="text-right">{formatEUR(item.list_price)}</TableCell>
                    <TableCell className="text-right font-medium">{formatEUR(item.ek)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
