import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { InternetDataService } from '../../services/internet-data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { MetricaServicio, Plan, Ticket } from '../../models/metrica.model';
import { Comentario } from '../../models/comentario.model';
import { Usuario } from '../../../../core/models/auth.model';
import { NavbarComponent } from '../navbar/navbar';
import { FooterComponent } from '../footer/footer';

@Component({
  selector: 'app-dashboard-admin',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, NavbarComponent, FooterComponent],
  templateUrl: './dashboard-admin.html',
  styleUrls: ['./dashboard-admin.css']
})
export class DashboardAdminComponent implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private dataService = inject(InternetDataService);
  public authService = inject(AuthService);

  metricas?: MetricaServicio;
  planes: Plan[] = [];
  usuarios: Usuario[] = [];
  comentarios: Comentario[] = [];
  consultas: any[] = [];
  consultaSeleccionada: any = null;

  tickets: Ticket[] = [];
  activeTab: 'resumen' | 'planes' | 'usuarios' | 'comentarios' | 'tickets' | 'consultas' = 'resumen';
  isLoading = signal(true);
  isSubmitting = signal(false);

  nuevoPlan: Partial<Plan> = { nombre_plan: '', tipo_plan: 'residencial', velocidad: '', precio: 0, estado: 'activo' };
  editandoPlanId: number | null = null;

  // Estado para modales de feedback
  feedbackTitle = '';
  feedbackMessage = '';
  isSuccess = true;

  ngOnInit(): void {
    this.cargarDatos();
  }

  get ticketsPendientes(): number {
    return this.tickets.filter(
      (ticket: any) =>
        ticket.estado !== 'resuelto' &&
        ticket.estado !== 'cerrado'
    ).length;
  }

  get ticketsFinalizados(): number {
    return this.tickets.filter(
      (ticket: any) =>
        ticket.estado === 'resuelto' ||
        ticket.estado === 'cerrado'
    ).length;
  }

  get consultasAtendidas(): number {
    return this.consultas.filter((consulta) =>
      this.esConsultaAtendida(consulta)
    ).length;
  }

  get consultasPendientes(): number {
    return this.consultas.length - this.consultasAtendidas;
  }

  get porcentajeConsultasAtendidas(): number {
    if (this.consultas.length === 0) {
      return 0;
    }

    return Math.round(
      (this.consultasAtendidas / this.consultas.length) * 100
    );
  }

  get porcentajeTicketsFinalizados(): number {
    if (this.tickets.length === 0) {
      return 0;
    }

    return Math.round(
      (this.ticketsFinalizados / this.tickets.length) * 100
    );
  }

  esConsultaAtendida(consulta: any): boolean {
    return (
      consulta?.estado === 'convertido' ||
      consulta?.estado === 'atendido'
    );
  }


  cargarDatos(): void {
    this.isLoading.set(true);
    forkJoin({
      metricas: this.dataService.getMetricasAdmin().pipe(
        catchError(() => of(undefined))
      ),
      planes: this.dataService.getPlanes().pipe(
        catchError(() => of([] as Plan[]))
      ),
      usuarios: this.dataService.getUsers().pipe(
        catchError(() => of([] as Usuario[]))
      ),
      tickets: this.dataService.getTicketsAdmin().pipe(
        catchError(() => of([] as Ticket[]))
      ),
      consultas: this.dataService.getConsultas().pipe(
        catchError(() => of([] as any[]))
      ),
      comentarios: this.dataService.getComentariosPendientes().pipe(
        catchError(() => of([] as Comentario[]))
      )
    }).subscribe({
      next: (res) => {
        this.metricas = res.metricas;
        this.planes = res.planes;
        this.usuarios = res.usuarios;
        this.tickets = res.tickets;
        this.consultas = res.consultas;
        this.comentarios = res.comentarios;
        this.cdr.markForCheck(); // zoneless: estos datos no son signals
        this.isLoading.set(false);
      },
      error: (err: any) => {
        this.mostrarFeedback('Error', err.error?.message || 'No se pudieron cargar los datos del servidor.', false);
        this.isLoading.set(false);
      }
    });
  }

  setTab(tab: any): void {
    this.activeTab = tab;
  }

  verConsulta(consulta: any): void {
    this.consultaSeleccionada = consulta;
    this.abrirModal('consultaModal');
  }

  marcarConsultaAtendida(consulta: any): void {
    if (!consulta || this.esConsultaAtendida(consulta)) {
      return;
    }

    const confirmado = confirm(
      `¿Deseas marcar como atendida la consulta de ${consulta.nombre}?`
    );

    if (!confirmado) {
      return;
    }

    this.convertirConsulta(consulta.id);
  }

  convertirConsulta(id: number): void {
    if (this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);

    this.dataService
      .updateConsultaEstado(id, 'convertido')
      .pipe(
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: () => {
          const consulta = this.consultas.find(
            (item) => item.id === id
          );

          if (consulta) {
            consulta.estado = 'convertido';
          }

          if (this.consultaSeleccionada?.id === id) {
            this.consultaSeleccionada.estado = 'convertido';
          }

          this.cerrarModal('consultaModal');

          this.mostrarFeedback(
            'Consulta atendida',
            'La consulta fue marcada como atendida correctamente.',
            true
          );
        },
        error: (err: any) => {
          this.mostrarFeedback(
            'Error',
            err.error?.message ||
              'No se pudo marcar la consulta como atendida.',
            false
          );
        }
      });
  }

  moderarComentario(id: number, estado: 'aprobado' | 'rechazado'): void {
    this.isSubmitting.set(true);
    this.dataService.actualizarEstadoComentario(id, estado).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.cargarDatos();
        this.mostrarFeedback('Moderación', `Comentario ${estado} correctamente.`, true);
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        this.mostrarFeedback('Error', err.error?.message || 'No se pudo procesar la moderación.', false);
      }
    });
  }

  eliminarPlan(id: number): void {
    if(confirm('¿Está seguro de eliminar este plan?')) {
      this.isSubmitting.set(true);
      this.dataService.deletePlan(id).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.cargarDatos();
          this.mostrarFeedback('Eliminado', 'El plan ha sido removido del catálogo.', true);
        },
        error: (err: any) => {
          this.isSubmitting.set(false);
          this.mostrarFeedback('Error', err.error?.message || 'No se pudo eliminar el plan.', false);
        }
      });
    }
  }

  actualizarEstadoTicket(id: number, estado: string): void {
    const ticket = this.tickets.find(
      (item: any) => item.id === id
    ) as any;

    if (!ticket || ticket.estado === estado) {
      return;
    }

    const estadoAnterior = ticket.estado;
    ticket.estado = estado;
    this.isSubmitting.set(true);

    this.dataService
      .updateTicketStatus(id, estado)
      .pipe(
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: () => {
          this.mostrarFeedback(
            'Ticket actualizado',
            `El ticket #${id} cambió al estado ${estado.replace('_', ' ')}.`,
            true
          );
        },
        error: (err: any) => {
          ticket.estado = estadoAnterior;

          this.mostrarFeedback(
            'Error',
            err.error?.message ||
              'No se pudo actualizar el estado del ticket.',
            false
          );
        }
      });
  }

  crearOActualizarPlan(): void {
    if (
      !this.nuevoPlan.nombre_plan ||
      !this.nuevoPlan.tipo_plan ||
      !this.nuevoPlan.velocidad ||
      this.nuevoPlan.precio === undefined ||
      this.nuevoPlan.precio === null ||
      this.nuevoPlan.precio <= 0 ||
      !this.nuevoPlan.estado
    ) {
      this.mostrarFeedback(
        'Campos requeridos',
        'Por favor, complete todos los campos obligatorios del plan: Nombre, Tipo, Velocidad, Precio (mayor a 0) y Estado antes de guardar.',
        false
      );
      return;
    }

    this.isSubmitting.set(true);
    const obs = this.editandoPlanId
      ? this.dataService.updatePlan(this.editandoPlanId, this.nuevoPlan)
      : this.dataService.createPlan(this.nuevoPlan);

    obs.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.cargarDatos();
        this.mostrarFeedback('Guardado', 'Los cambios en el plan se han persistido en la BD.', true);
        this.nuevoPlan = { nombre_plan: '', tipo_plan: 'residencial', velocidad: '', precio: 0, estado: 'activo' };
        this.editandoPlanId = null;
        this.cerrarModal('planModal');
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        this.mostrarFeedback('Error', err.error?.message || 'Error al guardar el plan.', false);
      }
    });
  }

  // Helpers de Modales
  private abrirModal(id: string): void {
    const el = document.getElementById(id);
    if (el && (window as any).bootstrap) {
      const m = new (window as any).bootstrap.Modal(el);
      m.show();
    }
  }

  cerrarModal(id: string): void {
    const el = document.getElementById(id);
    if (el && (window as any).bootstrap) {
      const m = (window as any).bootstrap.Modal.getInstance(el);
      m?.hide();
    }
  }

  private mostrarFeedback(title: string, msg: string, success: boolean): void {
    this.feedbackTitle = title;
    this.feedbackMessage = msg;
    this.isSuccess = success;
    this.cdr.markForCheck(); // la app es zoneless y estos campos no son signals
    this.abrirModal('feedbackModal');
  }
}
