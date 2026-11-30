import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ItemsApiService, ApiItemCategory, ApiItemRecord } from './items-api.service';

type ItemType = 'Perdido' | 'Encontrado';
type ItemFilter = 'Todos' | ItemType;

interface LostItem {
  id: number | string;
  title: string;
  category: string;
  location: string;
  date: string;
  type: ItemType;
  icon: string;
  color: string;
  description: string;
}

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly itemsApi = inject(ItemsApiService);
  protected apiConnected = false;
  protected query = '';
  protected selectedCategory = 'Todas as categorias';
  protected selectedFilter: ItemFilter = 'Todos';
  protected activeModal: 'report' | 'details' | null = null;
  protected selectedItem: LostItem | null = null;
  protected reportType: ItemType = 'Encontrado';
  protected submittedMessage = '';
  protected report = {
    title: '',
    category: '',
    location: '',
    date: '',
    description: '',
  };

  protected readonly categories = [
    'Todas as categorias',
    'Acessórios',
    'Eletrônicos',
    'Material escolar',
    'Garrafas e copos',
    'Documentos',
    'Outros',
  ];

  protected items: LostItem[] = [
    {
      id: 1,
      title: 'Garrafa térmica verde',
      category: 'Garrafas e copos',
      location: 'Biblioteca',
      date: '28 nov, 2026',
      type: 'Encontrado',
      icon: '🧴',
      color: 'mint',
      description: 'Garrafa térmica verde-escura, sem identificação. Encontrada em uma mesa perto da entrada da biblioteca.',
    },
    {
      id: 2,
      title: 'Estojo azul com canetas',
      category: 'Material escolar',
      location: 'Bloco de salas A',
      date: '27 nov, 2026',
      type: 'Perdido',
      icon: '✏️',
      color: 'blue',
      description: 'Estojo azul-marinho com algumas canetas e um marca-texto amarelo. Visto pela última vez no bloco A.',
    },
    {
      id: 3,
      title: 'Fone de ouvido sem fio',
      category: 'Eletrônicos',
      location: 'Laboratório de informática',
      date: '26 nov, 2026',
      type: 'Encontrado',
      icon: '🎧',
      color: 'lavender',
      description: 'Um fone de ouvido sem fio dentro de um estojo preto. Encontrado em uma bancada do laboratório.',
    },
    {
      id: 4,
      title: 'Chaveiro com duas chaves',
      category: 'Acessórios',
      location: 'Pátio central',
      date: '25 nov, 2026',
      type: 'Encontrado',
      icon: '🔑',
      color: 'sand',
      description: 'Chaveiro de tecido azul com duas chaves. Foi deixado na recepção do campus.',
    },
    {
      id: 5,
      title: 'Caderno de capa vermelha',
      category: 'Material escolar',
      location: 'Refeitório',
      date: '24 nov, 2026',
      type: 'Perdido',
      icon: '📕',
      color: 'rose',
      description: 'Caderno universitário de capa vermelha, com anotações de informática. Pode ter ficado no refeitório.',
    },
    {
      id: 6,
      title: 'Óculos de grau com estojo',
      category: 'Acessórios',
      location: 'Auditório',
      date: '22 nov, 2026',
      type: 'Encontrado',
      icon: '👓',
      color: 'peach',
      description: 'Óculos de armação escura guardados em um estojo. Encontrados após uma atividade no auditório.',
    },
  ];

  ngOnInit(): void {
    this.refreshItems();
  }

  private refreshItems(): void {
    this.itemsApi.listItems().subscribe({
      next: (records) => {
        this.apiConnected = true;
        this.items = records.map((record) => this.fromApi(record));
      },
      error: () => {
        this.apiConnected = false;
      },
    });
  }

  protected get filteredItems(): LostItem[] {
    const normalizedQuery = this.query.trim().toLocaleLowerCase('pt-BR');

    return this.items.filter((item) => {
      const matchesFilter = this.selectedFilter === 'Todos' || item.type === this.selectedFilter;
      const matchesCategory =
        this.selectedCategory === 'Todas as categorias' || item.category === this.selectedCategory;
      const searchableText = [item.title, item.category, item.location, item.description]
        .join(' ')
        .toLocaleLowerCase('pt-BR');
      const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);

      return matchesFilter && matchesCategory && matchesQuery;
    });
  }

  protected openReport(type: ItemType): void {
    this.reportType = type;
    this.report = { title: '', category: '', location: '', date: '', description: '' };
    this.submittedMessage = '';
    this.activeModal = 'report';
  }

  protected openDetails(item: LostItem): void {
    this.selectedItem = item;
    this.activeModal = 'details';
  }

  protected closeModal(): void {
    this.activeModal = null;
    this.selectedItem = null;
  }

  protected submitReport(): void {
    if (!this.report.title || !this.report.category || !this.report.location || !this.report.date) {
      return;
    }

    const [year, month, day] = this.report.date.split('-');
    const formattedDate = new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString(
      'pt-BR',
      { day: '2-digit', month: 'short', year: 'numeric' },
    );

    const payload = {
      title: this.report.title.trim(),
      description: this.report.description.trim() || undefined,
      type: this.reportType === 'Perdido' ? 'LOST' as const : 'FOUND' as const,
      category: this.toApiCategory(this.report.category),
      location: this.report.location.trim(),
      occurredAt: new Date(Number(year), Number(month) - 1, Number(day), 12).toISOString(),
    };

    if (this.apiConnected) {
      this.itemsApi.createItem(payload).subscribe({
        next: (record) => this.finishReport(this.fromApi(record), 'Anúncio salvo na API.'),
        error: () => {
          this.submittedMessage = 'Não foi possível salvar no servidor. Tente novamente.';
          this.activeModal = null;
        },
      });
      return;
    }

    this.finishReport(
      {
        id: Date.now(),
        title: payload.title,
        category: this.report.category,
        location: payload.location,
        date: formattedDate,
        type: this.reportType,
        icon: this.iconForCategory(this.report.category),
        color: 'mint',
        description: payload.description || 'Sem detalhes adicionais.',
      },
      'Anúncio adicionado apenas nesta sessão. A API ainda não está conectada.',
    );
  }

  private finishReport(item: LostItem, message: string): void {
    this.items = [item, ...this.items];
    this.selectedFilter = 'Todos';
    this.selectedCategory = 'Todas as categorias';
    this.query = '';
    this.submittedMessage = message;
    this.activeModal = null;
  }

  private fromApi(record: ApiItemRecord): LostItem {
    const categoryNames: Record<ApiItemCategory, string> = {
      ACCESSORIES: 'Acessórios',
      ELECTRONICS: 'Eletrônicos',
      SCHOOL_SUPPLIES: 'Material escolar',
      BOTTLES: 'Garrafas e copos',
      DOCUMENTS: 'Documentos',
      OTHER: 'Outros',
    };
    const category = categoryNames[record.category];
    const colors: Record<ApiItemCategory, string> = {
      ACCESSORIES: 'sand',
      ELECTRONICS: 'lavender',
      SCHOOL_SUPPLIES: 'blue',
      BOTTLES: 'mint',
      DOCUMENTS: 'rose',
      OTHER: 'peach',
    };

    return {
      id: record.id,
      title: record.title,
      category,
      location: record.location,
      date: new Date(record.occurredAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      type: record.type === 'LOST' ? 'Perdido' : 'Encontrado',
      icon: this.iconForCategory(category),
      color: colors[record.category],
      description: record.description || 'Sem detalhes adicionais.',
    };
  }

  private toApiCategory(category: string): ApiItemCategory {
    const categories: Record<string, ApiItemCategory> = {
      Acessórios: 'ACCESSORIES',
      Eletrônicos: 'ELECTRONICS',
      'Material escolar': 'SCHOOL_SUPPLIES',
      'Garrafas e copos': 'BOTTLES',
      Documentos: 'DOCUMENTS',
      Outros: 'OTHER',
    };

    return categories[category] ?? 'OTHER';
  }

  private iconForCategory(category: string): string {
    const icons: Record<string, string> = {
      Acessórios: '👜',
      Eletrônicos: '🎧',
      'Material escolar': '📒',
      'Garrafas e copos': '🧴',
      Documentos: '📄',
      Outros: '📦',
    };

    return icons[category] ?? '📦';
  }
}
