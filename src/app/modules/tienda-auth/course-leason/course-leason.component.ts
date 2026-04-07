import { Component, OnInit, OnDestroy } from '@angular/core'; 
import { TiendaAuthService } from '../service/tienda-auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import Player from '@vimeo/player';

declare function alertDanger([]: any): any;
declare function alertSuccess([]: any): any;

@Component({
  selector: 'app-course-leason',
  templateUrl: './course-leason.component.html',
  styleUrls: ['./course-leason.component.css']
})
export class CourseLeasonComponent implements OnInit, OnDestroy {
  safe_url_video: any = null;

  private last_video_id: number | null = null;
  private cached_safe_url: any = null;
  private vimeo_player: Player | null = null;

  slug: any = null;
  courses_selected: any = null;
  clase_selected: any = null;
  clases_checkeds_array: string[] = []; 
  porcentaje_progreso: number = 0; 
  
  selected_section_index: number = 0;

  constructor(
    public tiendaAuthService: TiendaAuthService,
    public activedRoute: ActivatedRoute,
    public router: Router,
    public Sanitizer: DomSanitizer,
  ) { }

  ngOnInit(): void {
    this.activedRoute.params.subscribe((resp: any) => {
      this.slug = resp.slug;
      if (this.slug) {
        this.initCourseData();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.vimeo_player) {
      this.vimeo_player.unload();
    }
  }

  initCourseData() {
    this.tiendaAuthService.courseLeason(this.slug).subscribe((resp: any) => {
      if (resp.message === 403) {
        alertDanger(resp.message_text);
        this.router.navigateByUrl("/");
        return; 
      }

      if (resp.course) {
        this.courses_selected = resp.course;
        
        const lastClaseId = localStorage.getItem("last_clase_id_" + this.courses_selected.id);
        let claseParaAbrir = null;

        if (lastClaseId && this.courses_selected.malla) {
            for (const [index, seccion] of this.courses_selected.malla.entries()) {
                const found = seccion.clases.find((c: any) => c.id == lastClaseId);
                if (found) {
                    claseParaAbrir = found;
                    this.selected_section_index = index; 
                    break;
                }
            }
        }

        if (!claseParaAbrir && this.courses_selected.malla?.length > 0) {
            if (this.courses_selected.malla[0].clases?.length > 0) {
                claseParaAbrir = this.courses_selected.malla[0].clases[0];
                this.selected_section_index = 0;
            }
        }

        if (claseParaAbrir) {
            this.openClase(claseParaAbrir);
        }
      }
      
      const progresoDB = resp.clases_checkeds || resp.course?.clases_checkeds;
      if (progresoDB) {
        this.clases_checkeds_array = Array.isArray(progresoDB) 
          ? progresoDB.map((id: any) => id.toString()) 
          : progresoDB.toString().split(',');
      }
      this.calcularPorcentaje();
    });
  }

  cargarDetalleCurso() {
    this.tiendaAuthService.showCourse(this.slug).subscribe((resp: any) => {
      if (resp.course && !this.courses_selected) {
        this.courses_selected = resp.course;
      }
    });
  }

  refreshSelectedClase(claseId: number) {
    if(!this.courses_selected || !this.courses_selected.malla) return;
    for (const [index, seccion] of this.courses_selected.malla.entries()) {
      const found = seccion.clases.find((c: any) => c.id === claseId);
      if (found) {
        this.selected_section_index = index; 
        this.openClase(found);
        break;
      }
    }
  }

  urlVideo(clase_selected: any) {
    if (!clase_selected || !clase_selected.vimeo) return '';
    if (this.last_video_id === clase_selected.id && this.cached_safe_url) {
      return this.cached_safe_url;
    }
    
    this.last_video_id = clase_selected.id;
    let vimeoId = clase_selected.vimeo.split('/').pop(); 
    let urlConParametros = `https://player.vimeo.com/video/${vimeoId}?api=1&player_id=vimeo-player`;
    
    this.cached_safe_url = this.Sanitizer.bypassSecurityTrustResourceUrl(urlConParametros);
    return this.cached_safe_url;
  }

  openClase(clase: any) {
    if (this.clase_selected && this.clase_selected.id === clase.id) {
        return; 
    }
    this.clase_selected = clase;
    console.log("CLASE SELECCIONADA ACTUALMENTE:", this.clase_selected);
    
    if(this.courses_selected) {
        localStorage.setItem("last_clase_id_" + this.courses_selected.id, clase.id);
        
        this.courses_selected.malla.forEach((seccion: any, index: number) => {
            if (seccion.clases.find((c: any) => c.id == clase.id)) {
                this.selected_section_index = index;
            }
        });
    }

    this.urlVideo(clase);

    setTimeout(() => {
        this.initVimeoSmartFeatures();
    }, 1500); 
  }

  initVimeoSmartFeatures() {
    const iframe = document.getElementById('vimeo-player') as HTMLIFrameElement;
    if (!iframe) {
        console.error("ERROR: No se encontró el iframe con id='vimeo-player'");
        return;
    }

    this.vimeo_player = new Player(iframe);

    this.vimeo_player.ready().then(() => {
        console.log("REPRODUCTOR VIMEO LISTO (READY)");
        
        const tiempoGuardado = this.clase_selected?.vimeo_last_time_second || 
                               this.clase_selected?.last_time_second || 0;
        
        console.log("TIEMPO A SINCRONIZAR:", tiempoGuardado);

        if (tiempoGuardado > 0) {
            setTimeout(() => {
                this.vimeo_player?.setCurrentTime(Number(tiempoGuardado))
                    .then((actualTime) => {
                        console.log("SALTO EXITOSO. Tiempo actual en el player:", actualTime);
                    })
                    .catch((error) => {
                        console.error("ERROR AL INTENTAR EL SALTO (setCurrentTime):", error);
                    });
            }, 600);
        } else {
            console.warn("NO SE REALIZÓ SALTO: El tiempo guardado es 0 o indefinido.");
        }
    });

    // 🟢 NUEVO: EVENTO CUANDO EL VIDEO TERMINA (Para marcar verde)
    this.vimeo_player.on('ended', () => {
        console.log("VIDEO FINALIZADO AUTOMÁTICAMENTE");
        this.marcarComoVisto(this.clase_selected.id);
    });

    this.vimeo_player.on('timeupdate', (data) => {
      const segundos = Math.floor(data.seconds);
      
      // 🟢 LOGICA EXTRA: Si llega al 95% del video, también marcarlo como visto
      // Esto evita que si el video tiene 2 segundos de negro al final, nunca se marque.
      if (data.percent >= 0.95) {
         if (!this.isClaseVista(this.clase_selected.id)) {
            this.marcarComoVisto(this.clase_selected.id);
         }
      }

      if (segundos > 0 && segundos % 5 === 0) {
        this.saveVideoProgress(data.seconds);
      }
    });
  }
  
  saveVideoProgress(segundos: number) {
    const data = {
        course_id: this.courses_selected.id,
        course_clase_id: this.clase_selected.id,
        last_time_second: segundos
    };
    this.tiendaAuthService.saveVideoProgress(data).subscribe();
  }

  marcarComoVisto(claseId: number) {
    if (!this.courses_selected) return;
    
    // Evitamos peticiones dobles si ya está marcada
    if (this.isClaseVista(claseId)) return;

    let data = {
      course_id: this.courses_selected.id,
      lesson_id: claseId
    };
    this.tiendaAuthService.updateLessonState(data).subscribe((resp: any) => {
      const idStr = claseId.toString();
      if (!this.clases_checkeds_array.includes(idStr)) {
        this.clases_checkeds_array.push(idStr);
        this.calcularPorcentaje();
        alertSuccess("¡Lección completada!");
      }
    });
  }

  isClaseVista(claseId: any): boolean {
    if (!this.clases_checkeds_array || this.clases_checkeds_array.length === 0) return false;
    return this.clases_checkeds_array.includes(claseId.toString());
  }

  calcularPorcentaje() {
    if (!this.courses_selected || !this.courses_selected.malla) return;
    let total = 0;
    this.courses_selected.malla.forEach((m: any) => {
        if(m.clases) total += m.clases.length;
    });
    if (total > 0) {
      this.porcentaje_progreso = Math.round((this.clases_checkeds_array.length / total) * 100);
    }
  }

  getFileUrl(file: any): string {
    if (!file) return '#';
    const baseUrl = this.tiendaAuthService.url_servicios.replace('/api', '');
    const fileName = file.name_file || (file.url ? file.url.split('/').pop() : null);
    //const fileName = file.file || file.name_file;
    if (!fileName) return '#';
    return `${baseUrl}/storage/clases_files/${fileName}`;
  }

  downloadForzado(file: any) {
    const urlFinal = this.getFileUrl(file);
    if (urlFinal !== '#') {
        window.open(urlFinal, '_blank');
    }
  }
}