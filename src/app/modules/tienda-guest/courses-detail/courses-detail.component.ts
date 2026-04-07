
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TiendaGuestService } from '../service/tienda-guest.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CartService } from '../service/cart.service';
import { ToastrService } from 'ngx-toastr';

declare function courseView(): any;
declare function showMoreBtn(): any;
declare function magnigyPopup(): any;

@Component({
  selector: 'app-courses-detail',
  templateUrl: './courses-detail.component.html',
  styleUrls: ['./courses-detail.component.css']
})
export class CoursesDetailComponent implements OnInit {

  SLUG: any = null;
  LANDING_COURSE: any = null;
  courses_related_instructor: any = [];
  courses_related_categories: any = [];
  campaing_discount_id: any
  DISCOUNT: any = null;
  user: any = null;

  // Variables para el tiempo restante
  timeRemaining: string = "Cargando...";
  is_have_course:any = false;
  constructor(
    public activedRouter: ActivatedRoute,
    public tiendaGuestService: TiendaGuestService,
    public cartService: CartService,
    public toaster: ToastrService,
    public router: Router,
  ) { }

  ngOnInit(): void {
    this.activedRouter.params.subscribe((resp: any) => {
      this.SLUG = resp.slug;
    });

    this.activedRouter.queryParams.subscribe((resp: any) => {
      this.campaing_discount_id = resp.campaing_discount;
    });

    this.tiendaGuestService.landingCourse(this.SLUG, this.campaing_discount_id).subscribe((resp: any) => {
      console.log("Respuesta de API:", resp);
      this.LANDING_COURSE = resp.course;
      this.courses_related_instructor = resp.courses_related_instructor;
      this.courses_related_categories = resp.courses_related_categories;
      this.DISCOUNT = resp.DISCOUNT;

      if (this.DISCOUNT) {
        this.LANDING_COURSE.discount_g = resp.DISCOUNT;
        
        // Iniciamos el contador. Usamos end_date que viene del descuento.
        if (this.DISCOUNT.end_date) {
          this.startTimer(this.DISCOUNT.end_date);
        }
      }

      setTimeout(() => {
        magnigyPopup();
      }, 50);
      this.is_have_course = resp.is_have_course;
    });

    setTimeout(() => {
      courseView();
      showMoreBtn();
    }, 50);

    this.user = this.cartService.authService.user;
  }

  // MÉTODO PARA EL CONTADOR (Fuera de ngOnInit)
  startTimer(date: string) {
    // Convertimos la fecha de la base de datos a formato manejable por JS
    const eventDate = new Date(date).getTime();
    
    const x = setInterval(() => {
      const now = new Date().getTime();
      const distance = eventDate - now;

      if (distance < 0) {
        clearInterval(x);
        this.timeRemaining = "PROMOCIÓN TERMINADA";
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      // Actualizamos la variable que se muestra en el HTML
      this.timeRemaining = `${days}d ${hours}h ${minutes}m ${seconds}s`;
    }, 1000);
  }

  getNewTotal(COURSE: any, DESCOUNT_BANNER: any) {
    if (DESCOUNT_BANNER.type_discount == 1) {
      return COURSE.precio_cop - COURSE.precio_cop * (DESCOUNT_BANNER.discount * 0.01);
    } else {
      return COURSE.precio_cop - DESCOUNT_BANNER.discount;
    }
  }

  getTotalPriceCourse(COURSE: any) {
    if (COURSE.discount_g) {
      return this.getNewTotal(COURSE, COURSE.discount_g);
    }
    return COURSE.precio_cop;
  }
  

  addCart() {
    if (!this.user) {
      this.toaster.error('NECESITAS REGISTRARTE EN LA TIENDA');
      this.router.navigateByUrl('auth/login');
      return;
      
    }
    let data = {
      course_id: this.LANDING_COURSE.id,
      type_discount: this.LANDING_COURSE.discount_g ? this.LANDING_COURSE.discount_g.type_discount : null,
      discount: this.LANDING_COURSE.discount_g ? this.LANDING_COURSE.discount_g.discount : null,
      type_campaing: this.LANDING_COURSE.discount_g ? this.LANDING_COURSE.discount_g.type_campaing : null,
      code_cupon: null,
      code_discount: this.LANDING_COURSE.discount_g ? this.LANDING_COURSE.discount_g.code : null,
      precio_unitario:this.LANDING_COURSE.precio_cop,
      total: this.getTotalPriceCourse(this.LANDING_COURSE)

    };
    this.cartService.registerCart(data).subscribe((resp:any) => {
      console.log(resp);
      if (resp.message == 403) {
         this.toaster.error('ESTE CURSO YA SE ENCUENTRA EN EL CARRITO DETAIL');       
      }else{
        this.toaster.success('CURSO AGREGADO AL CARRITO EXITOSAMENTE');
        this.cartService.addCart(resp.cart);
      }      
    })   
  }

  
}
