import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, ComponentRef, ViewContainerRef, OnDestroy } from '@angular/core';
import { UserService } from '../services/user.service';
import { User } from '../models/user.model';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('roleChart', { static: false }) roleChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('formContainer', { read: ViewContainerRef }) formContainer!: ViewContainerRef;

  users: User[] = [];
  showModal = false;
  private chart: any;
  private chartLib: any;
  private userSubscription?: Subscription;
  private formComponentRef?: ComponentRef<any>;

  constructor(private userService: UserService) { }

  ngOnInit(): void {
    // Subscribe to user updates
    this.userSubscription = this.userService.getUsers().subscribe(users => {
      this.users = users;
      if (this.chart) {
        this.updateChart();
      }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    // Lazy load Chart.js
    await this.loadChartLibrary();
    this.initializeChart();
  }

  ngOnDestroy(): void {
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
    if (this.chart) {
      this.chart.destroy();
    }
  }

  private async loadChartLibrary(): Promise<void> {
    try {
      this.chartLib = await import('chart.js/auto');
    } catch (error) {
      console.error('Failed to load Chart.js:', error);
    }
  }

  private initializeChart(): void {
    if (!this.chartLib || !this.roleChartRef) {
      return;
    }

    const ctx = this.roleChartRef.nativeElement.getContext('2d');
    if (!ctx) {
      return;
    }

    const roleData = this.calculateRoleDistribution();

    this.chart = new this.chartLib.Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Admin', 'Editor', 'Viewer'],
        datasets: [{
          label: 'User Role Distribution',
          data: roleData,
          backgroundColor: [
            '#1c4980',
            '#5a7ba6',
            '#9ab3d1'
          ],
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'bottom'
          },
          title: {
            display: false
          }
        }
      }
    });
  }

  private calculateRoleDistribution(): number[] {
    const adminCount = this.users.filter(u => u.role === 'Admin').length;
    const editorCount = this.users.filter(u => u.role === 'Editor').length;
    const viewerCount = this.users.filter(u => u.role === 'Viewer').length;
    return [adminCount, editorCount, viewerCount];
  }

  private updateChart(): void {
    if (!this.chart) {
      return;
    }

    const roleData = this.calculateRoleDistribution();
    this.chart.data.datasets[0].data = roleData;
    this.chart.update();
  }

  async openUserForm(): Promise<void> {
    this.showModal = true;

    // Wait for view to render the container
    setTimeout(async () => {
      if (!this.formContainer) {
        return;
      }

      try {
        // Lazy load the UserFormComponent
        const { UserFormComponent } = await import('../user-form/user-form.component');

        this.formContainer.clear();
        this.formComponentRef = this.formContainer.createComponent(UserFormComponent);

        // Subscribe to the form's userSubmitted event
        this.formComponentRef.instance.userSubmitted.subscribe((user: User) => {
          this.userService.addUser(user);
          this.closeModal();
        });

        // Subscribe to the form's cancelled event
        this.formComponentRef.instance.cancelled.subscribe(() => {
          this.closeModal();
        });
      } catch (error) {
        console.error('Failed to load UserFormComponent:', error);
      }
    }, 0);
  }

  closeModal(): void {
    this.showModal = false;
    if (this.formComponentRef) {
      this.formComponentRef.destroy();
      this.formComponentRef = undefined;
    }
  }
}
