import { Component, OnInit } from '@angular/core';
import { HomeService } from './services/home.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { CartService } from '../tienda-guest/service/cart.service';

declare var $:any ;
declare function HOMEINIT([]):any;
declare function banner_home():any;
declare function countdownT():any;
@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit{

  CATEGORIES:any = [];
  COURSES_HOME:any = [];
  group_courses_categories:any = [];
  DESCOUNT_BANNER:any = null;
  DESCOUNT_BANNER_COURSES:any = [];

  DESCOUNT_FLASH:any = null;
  DESCOUNT_FLASH_COURSES:any = [];

  user:any = null;

  constructor(
    public homeService: HomeService,
    public toaster: ToastrService,
    public cartService: CartService,
    public router: Router,
  ){
    setTimeout(() => {
      HOMEINIT($);
    }, 50);
  }

  ngOnInit(): void {    
    this.homeService.home().subscribe((resp:any) => {
      console.log(resp);
      this.CATEGORIES = resp.categories;
      this.COURSES_HOME = resp.courses_home.data;
      this.group_courses_categories = resp.group_courses_categories;
      this.DESCOUNT_BANNER = resp.DESCOUNT_BANNER;
      this.DESCOUNT_BANNER_COURSES = resp.DESCOUNT_BANNER_COURSES;
      this.DESCOUNT_FLASH = resp.DESCOUNT_FLASH;
      this.DESCOUNT_FLASH_COURSES = resp.DESCOUNT_FLASH_COURSES;
      setTimeout(() => {
        banner_home();
        countdownT();
      }, 50);
    })

    this.user = this.cartService.authService.user;
    
  }

 getNewTotal(COURSE: any, DESCOUNT_BANNER: any) {
  // Quitamos los asteriscos y dejamos solo la función Number
  const precio = Number(COURSE.precio_cop);
  const descuento = Number(DESCOUNT_BANNER.discount);

  if (DESCOUNT_BANNER.type_discount == 1) { // Porcentaje
    return precio - precio * (descuento * 0.01);
  } else { // Valor fijo
    return precio - descuento;
  }
}

getTotalPriceCourse(COURSE: any) {
  if (COURSE.discount_g) {
    return this.getNewTotal(COURSE, COURSE.discount_g);
  }
  return Number(COURSE.precio_cop);
}

  // getNewTotal(COURSE:any,DESCOUNT_BANNER:any){
  //   if(DESCOUNT_BANNER.type_discount == 1){
  //     return COURSE.precio_cop - COURSE.precio_cop*(DESCOUNT_BANNER.discount*0.01);
  //   }else{
  //     return COURSE.precio_cop - DESCOUNT_BANNER.discount;
  //   }
  // }

  // getTotalPriceCourse(COURSE:any){
  //   if(COURSE.discount_g){
  //     return this.getNewTotal(COURSE,COURSE.discount_g);
  //   }
  //   return COURSE.precio_cop;
  // }

    addCart(LANDING_COURSE:any, DESCOUNT_CAMPAING:any = null) {
    if (!this.user) {
      this.toaster.error('NECESITAS REGISTRARTE EN LA TIENDA');
      this.router.navigateByUrl('auth/login');
      return;      
    }

    
    if (DESCOUNT_CAMPAING) {
      LANDING_COURSE.discount_g = DESCOUNT_CAMPAING;      
    }

    let data = {
      course_id: LANDING_COURSE.id,
      type_discount: LANDING_COURSE.discount_g ? LANDING_COURSE.discount_g.type_discount : null,
      discount: LANDING_COURSE.discount_g ? LANDING_COURSE.discount_g.discount : null,
      type_campaing: LANDING_COURSE.discount_g ? LANDING_COURSE.discount_g.type_campaing : null,
      code_cupon: null,
      code_discount: LANDING_COURSE.discount_g ? LANDING_COURSE.discount_g.code : null,
      precio_unitario:LANDING_COURSE.precio_cop,
      total: this.getTotalPriceCourse(LANDING_COURSE)

    };
    this.cartService.registerCart(data).subscribe((resp:any) => {
      console.log(resp);
      if (resp.message == 403) {
         this.toaster.error(resp.message_text);       
      }else{
        this.toaster.success('CURSO AGREGADO AL CARRITO EXITOSAMENTE');
        this.cartService.addCart(resp.cart);
      }      
    })   
  }

}
