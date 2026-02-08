import { useState } from 'react';
import { useArticles, useDeleteArticle, useCreateArticle, useUpdateArticle } from '@/hooks/useArticles';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatEUR } from '@/lib/formatting';
import { Search, Plus, Pencil, Trash2, Upload } from 'lucide-react';
import ArticleImport from './ArticleImport';
import type { Article } from '@/types';

export default function ArticlesPage() {
  const [search, setSearch] = useState('');
  const { data: articlesList, isLoading } = useArticles({ search, limit: 200 });
  const deleteMutation = useDeleteArticle();
  const createMutation = useCreateArticle();
  const updateMutation = useUpdateArticle();
  const [editArticle, setEditArticle] = useState<Article | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [form, setForm] = useState({ article_number: '', description: '', list_price: 0, ek: 0 });

  const openEdit = (article: Article) => {
    setForm({ article_number: article.article_number, description: article.description, list_price: article.list_price, ek: article.ek });
    setEditArticle(article);
  };

  const openCreate = () => {
    setForm({ article_number: '', description: '', list_price: 0, ek: 0 });
    setShowCreate(true);
  };

  const handleSave = async () => {
    if (editArticle) {
      await updateMutation.mutateAsync({ id: editArticle.id, data: form });
      setEditArticle(null);
    } else {
      await createMutation.mutateAsync(form);
      setShowCreate(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Artikelstamm</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImport(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Excel-Import
          </Button>
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Artikel anlegen
          </Button>
        </div>
      </div>

      {showImport && (
        <ArticleImport onClose={() => setShowImport(false)} />
      )}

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
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Laden...</TableCell>
                </TableRow>
              ) : (articlesList || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    {search ? 'Keine Artikel gefunden' : 'Noch keine Artikel vorhanden. Importieren Sie eine Preisliste oder legen Sie Artikel manuell an.'}
                  </TableCell>
                </TableRow>
              ) : (
                (articlesList || []).map((article) => (
                  <TableRow key={article.id}>
                    <TableCell className="font-mono">{article.article_number}</TableCell>
                    <TableCell>{article.description}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{article.list_price ? formatEUR(article.list_price) : '-'}</TableCell>
                    <TableCell className="text-right font-medium">{formatEUR(article.ek)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(article)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm('Artikel löschen?')) deleteMutation.mutate(article.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editArticle || showCreate} onOpenChange={(open) => { if (!open) { setEditArticle(null); setShowCreate(false); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editArticle ? 'Artikel bearbeiten' : 'Neuer Artikel'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Artikelnummer</Label>
              <Input value={form.article_number} onChange={(e) => setForm(f => ({ ...f, article_number: e.target.value }))} />
            </div>
            <div>
              <Label>Beschreibung</Label>
              <Input value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div>
              <Label>Listenpreis</Label>
              <Input type="number" step="0.01" value={form.list_price} onChange={(e) => setForm(f => ({ ...f, list_price: Number(e.target.value) }))} />
            </div>
            <div>
              <Label>EK</Label>
              <Input type="number" step="0.01" value={form.ek} onChange={(e) => setForm(f => ({ ...f, ek: Number(e.target.value) }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditArticle(null); setShowCreate(false); }}>Abbrechen</Button>
            <Button onClick={handleSave}>Speichern</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
