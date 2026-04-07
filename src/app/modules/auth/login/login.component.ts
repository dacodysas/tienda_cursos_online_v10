import { Component, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { Router } from '@angular/router';

declare function _clickDoc():any;
@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  defaultAuth: any = {
    email: 'cliente@gmail.com',
    password: '12345678',
  };
   hasError: boolean = false;

  //auth/login
  email:any = null;
  password:any = null;

  //auth/register  
  email_register:any = null;
  name:any = null;
  surname:any = null;
  password_register:any = null;
  password_confirmation:any = null;
  
  


  constructor(
    public authService: AuthService,
    public router: Router,
  ){}

  ngOnInit(): void{
    setTimeout(() => {
      _clickDoc();
    }, 50);

    if(this.authService.user) {
    this.router.navigateByUrl('/');
    return;
  }
  }
  
  

  login(){
    if (!this.email || !this.password) {
      alert('Necesitas ingresar todos los campos');
      return;      
    }
    this.authService.login(this.email, this.password).subscribe((resp:any)=>{
      console.log(resp);
      if (resp) {
        window.location.reload();        
      }else{
        alert('Las credenciales no existen')

      }
    })
  }

  register(){
    if (!this.email_register || !this.name || !this.surname || !this.password_register || !this.password_confirmation) {
      alert('Todos los campos son nocesarios');
      return;      
    }
    if (this.password_register != this.password_confirmation) {
      alert('Las contraseñas con diferentes');
      return;
      
    }

    let data = {
      email: this.email_register,
      name: this.name,
      surname: this.surname,
      password: this.password_register,
      password_confirmation: this.password_confirmation,
    }
    this.authService.regiter(data).subscribe((resp:any) => {
      console.log(resp);
      alert('El Usuario se a registrado correctamente')
    }, Error => {
      alert('Las credenciales ingresadas ya existen')
      console.log(Error);
    })
  }
  
}
