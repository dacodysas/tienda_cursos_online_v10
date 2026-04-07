import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CartService } from '../../tienda-guest/service/cart.service';
import { ToastrService } from 'ngx-toastr';

declare var paypal: any;

@Component({
  selector: 'app-list-carts',
  templateUrl: './list-carts.component.html',
  styleUrl: './list-carts.component.scss'
})
export class ListCartsComponent implements OnInit {

  is_loading: boolean = false;
  listCarts: any = [];
  totalSum: number = 0;
  finalTotal: number = 0; // Agregada para evitar el error de compilación
  totalSumUSD: number = 0;
  code: any = null;

  @ViewChild('paypal', { static: true }) paypalElement?: ElementRef;

  constructor(
    public cartService: CartService,
    public toaster: ToastrService,
  ) { }

  ngOnInit(): void {
    this.cartService.currentData$.subscribe((resp: any) => {
      this.listCarts = resp;
      
      // Cálculo de Subtotal (Precios base)
      this.totalSum = this.listCarts.reduce((sum: number, item: any) => sum + item.precio_unitario, 0);
      
      // Cálculo de Total Final (Lo que el usuario realmente paga con descuentos aplicados)
      this.finalTotal = this.listCarts.reduce((sum: number, item: any) => sum + item.total, 0);

      if (this.finalTotal > 0) {
        this.getConvertPrice();
      } else {
        this.totalSumUSD = 0;
      }
    });

    paypal.Buttons({
      style: {
        color: "gold",
        shape: "rect",
        layout: "vertical"
      },
      createOrder: (data: any, actions: any) => {
        if (this.finalTotal <= 0 || this.listCarts.length === 0) {
          this.toaster.error('DEBES TENER UN PRODUCTO EN TU CARRITO', 'ERROR VALIDACIÓN');
          return false;
        }
        if (this.totalSumUSD <= 0) {
          this.toaster.error('OBTENIENDO TASA DE CAMBIO REAL... POR FAVOR ESPERE', 'SISTEMA');
          return false;
        }
        return actions.order.create({
          purchase_units: [{
            amount: {
              description: "COMPRA DE CURSOS EN ÍNDICE",
              currency_code: "USD",
              value: this.totalSumUSD.toFixed(2).toString(),
            }
          }]
        });
      },
      onApprove: async (data: any, actions: any) => {
        let Order = await actions.order.capture();
        let dataT = {
          method_payment: 'PAYPAL',
          currency_total: 'COP',
          currency_payment: 'USD',
          total: this.finalTotal,
          amount_paid: this.totalSumUSD,
          n_transaccion: Order.purchase_units[0].payments.captures[0].id,
        };
        this.cartService.checkout(dataT).subscribe((resp: any) => {
          if (resp.message == 200) {
            this.toaster.success("¡GRACIAS POR TU COMPRA!", "ÉXITO");
            this.cartService.resetCart();
            setTimeout(() => { window.location.href = "/"; }, 2500);
          }
        });
      },
      onError: (err: any) => {
        this.toaster.error('HUBO UN ERROR AL PROCESAR EL PAGO CON PAYPAL');
      }
    }).render(this.paypalElement?.nativeElement);
  }

  getConvertPrice() {
    this.is_loading = true;
    this.cartService.getConvertPrice(this.finalTotal).subscribe((resp: any) => {
      this.totalSumUSD = resp.total_usd;
      this.is_loading = false;
    }, error => {
      this.is_loading = false;
      this.toaster.warning("Error al sincronizar moneda.");
    });
  }

  getNameCampaing(type: number) {
    let Name = "";
    switch (type) {
      case 1: Name = "CAMPAÑA NORMAL"; break;
      case 2: Name = "CAMPAÑA FLASH"; break;
      case 3: Name = "CAMPAÑA BANNER"; break;
    }
    return Name;
  }

  removeItem(cart: any) {
    this.cartService.deleteCart(cart.id).subscribe((resp) => {
      this.toaster.success('EL CURSO SE HA REMOVIDO CORRECTAMENTE');
      this.cartService.removeItemCart(cart);
      if (this.finalTotal > 0) {
        this.getConvertPrice();
      } else {
        this.totalSumUSD = 0;
      }
    });
  }

  applyCupon() {
    if (!this.code) {
      this.toaster.error("NECESITAS INGRESAR UN CUPÓN");
      return;
    }
    let data = { code: this.code };
    this.cartService.applyCupon(data).subscribe((resp: any) => {
      if (resp.message == 403) {
        this.toaster.error(resp.message_text);
      } else {
        this.cartService.resetCart();
        resp.carts.data.forEach((cart: any) => {
          this.cartService.addCart(cart);
        });
        this.toaster.success("EL CUPÓN SE HA REGISTRADO CORRECTAMENTE");
        this.getConvertPrice(); 
      }
    });
  }
}