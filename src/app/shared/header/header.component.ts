import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { AuthService } from '../../modules/auth/service/auth.service';
import { CartService } from '../../modules/tienda-guest/service/cart.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { TiendaGuestService } from '../../modules/tienda-guest/service/tienda-guest.service';
import { debounceTime, fromEvent } from 'rxjs';

declare function cartSidenav():any;
declare function _clickDocTwo():any;

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit, AfterViewInit {
  user:any = null; 
  listCarts: any = [];
  totalSum: any = 0;

  search:any = null;

  @ViewChild("filter") filter?:ElementRef;
  source:any;
  
  listCourses:any = [];
  constructor(
    public authService: AuthService,  
    public cartService: CartService, 
    public toaster: ToastrService,    
    public router:Router,
    public tiendaGuest: TiendaGuestService,
  ){}

  ngOnInit(): void {
    this.user = this.authService.user;

    this.cartService.currentData$.subscribe((resp:any) => {
      this.listCarts = resp;
      this.totalSum = this.listCarts.reduce((sum:number, item:any) => sum + item.total,0);
    });

    if(this.user){
      this.cartService.listCart().subscribe((resp:any) => {
        resp.carts.data.forEach((cart:any) => {
          this.cartService.addCart(cart);
        });
      });
    }

    setTimeout(() => {
      cartSidenav();
      _clickDocTwo();
    }, 50);
  }

  ngAfterViewInit(): void {
    this.source = fromEvent(this.filter?.nativeElement,"keyup");
    this.source.pipe(debounceTime(500)).subscribe((resp:any) => {
      console.log(this.search);
      // es el filtro
      let data = {
        search: this.search
      }
      if(this.search.length > 0){
        this.tiendaGuest.listCourses(data).subscribe((resp:any) => {
          console.log(resp);
          this.listCourses = resp.courses.data;
        })
      }
    })
  }

  logout(){
    this.authService.logout();
  }

  removeItem(cart:any){
    this.cartService.deleteCart(cart.id).subscribe((resp) => {
      this.toaster.success('EL CURSO SE HA REMOVIDO CORRECTAMENTE');
      this.cartService.removeItemCart(cart);
    });
  }

   searchCourses(){
    // this.router.navigateByUrl();
    window.location.href = "/cursos?search="+this.search;
  }
}
