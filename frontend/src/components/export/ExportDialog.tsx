import { exportApi } from '@/lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, FileText } from 'lucide-react';

interface Props {
  projectId: number;
  projectName: string;
  onClose: () => void;
}

export default function ExportDialog({ projectId, projectName, onClose }: Props) {
  const downloadExcel = () => {
    window.open(exportApi.excelUrl(projectId), '_blank');
    onClose();
  };

  const downloadPdf = () => {
    window.open(exportApi.pdfUrl(projectId), '_blank');
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export: {projectName}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <button
            onClick={downloadExcel}
            className="flex flex-col items-center gap-3 p-6 border rounded-lg hover:bg-muted transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-10 w-10 text-green-600" />
            <div className="text-center">
              <p className="font-medium">Excel-Export</p>
              <p className="text-xs text-muted-foreground">Vollständige Kalkulation als .xlsx</p>
            </div>
          </button>
          <button
            onClick={downloadPdf}
            className="flex flex-col items-center gap-3 p-6 border rounded-lg hover:bg-muted transition-colors cursor-pointer"
          >
            <FileText className="h-10 w-10 text-red-600" />
            <div className="text-center">
              <p className="font-medium">PDF-Export</p>
              <p className="text-xs text-muted-foreground">Kundenangebot als .pdf</p>
            </div>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
