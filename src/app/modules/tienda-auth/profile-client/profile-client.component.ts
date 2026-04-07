import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../auth/service/auth.service';
import { TiendaAuthService } from '../service/tienda-auth.service';
import { ToastrService } from 'ngx-toastr';
import { ActivatedRoute } from '@angular/router';
//impotampos para foto del certificado
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas'; // Sin el "import * as"


declare function alertSuccess([]):any;
declare function alertDanger([]):any;
@Component({
  selector: 'app-profile-client',
  templateUrl: './profile-client.component.html',
  styleUrl: './profile-client.component.scss'
})

export class ProfileClientComponent implements OnInit{
  currentDate: any = new Date();
  showModal: boolean = false;
  selectedCourse: any = null;

  nav_option:number = 1;
  selected_course_tab: number = 1;
  selected_tab: number = 1;

  enrolled_course_count:number = 0;
  active_course_count:number = 0;
  termined_course_count:number = 0;
  user:any = null;

  enrolled_courses:any = [];
  active_courses:any = [];
  termined_courses:any = [];

  sale_details:any = [];
  sale_detail_selected:any = null;
  message:any = null;
  rating:number = 0;

  sales:any = [];
  // 
  sale_selected:any = null;

  name: any = null;
  surname: any = null;
  identificationNumber: any = null;
  email: any = null;
  phone: any = null;
  profesion: any = null;
  description: any = null;
  password:any = null;
  new_password:any = null;
  file_imagen:any = null;

  constructor(
    public authService: AuthService,
    public tiendaAuth: TiendaAuthService,
     public toaster: ToastrService, 
     private activatedRoute: ActivatedRoute,
  ) {
    
  }

  ngOnInit(): void {

    this.activatedRoute.queryParams.subscribe(params => {
        if (params['tab'] === 'config') {
            this.nav_option = 5;
        } else {
            // 'panel' o cualquier otro valor volverá al Dashboard
            this.nav_option = 1;
        }
    });  
    
  this.tiendaAuth.profileClient().subscribe((resp: any) => {
    console.log(resp);
    // 1. Datos de contadores
    this.enrolled_course_count = resp.enrolled_course_count;
    this.active_course_count = resp.active_course_count;
    this.termined_course_count = resp.termined_course_count;

    // 2. Datos del usuario (Tus variables originales intactas)
    this.user = resp.user;
    this.name = this.user.name;
    this.surname = this.user.surname;
    this.identificationNumber = resp.user.identificationNumber;
    this.email = this.user.email;
    this.phone = this.user.phone;
    this.profesion = this.user.profesion;
    this.description = this.user.description;

    // 3. Listas de cursos (Agregamos la lógica del 100% para el certificado)
    this.enrolled_courses = (resp.enrolled_courses || []).map((c: any) => {
      if (Number(c.state) === 2) { c.percentage = 100; }
      return c;
    });

    this.active_courses = resp.active_courses;

    this.termined_courses = (resp.termined_courses || []).map((c: any) => {
      c.percentage = 100; // Si está en terminados, siempre es 100%
      return c;
    });

    // 4. Ventas y detalles
    this.sale_details = resp.sale_details;
    this.sales = resp.sales.data;
  });
}

 navOption(nav: number, tab: number = 1): void {
    this.nav_option = nav; // Cambia a la sección de "Cursos" (la 2)
    if (nav === 2) {
        this.selected_course_tab = tab; // Esto es lo que abre la pestaña 1, 2 o 3
    }
}

  logout(){
    this.authService.logout();
  }
  backlist(){
    this.sale_detail_selected = null;
    this.rating = 0;
    this.message = null;
  }
  openReview(sale_detail:any){
    this.sale_detail_selected = sale_detail;
    if(this.sale_detail_selected.review){
      this.rating = this.sale_detail_selected.review.rating;
      this.message = this.sale_detail_selected.review.message;
    }
  }

  selectedRating(rating:number){
    this.rating = rating;
  }

  saveReview(){
    if(!this.message || !this.rating){
      this.toaster.warning("LA CALIFICACIÓN Y EL MENSAJE SON OBLIGATORIOS");
      return;
    }
    let data = {
      course_id: this.sale_detail_selected.course.id,
      sale_detail_id: this.sale_detail_selected.id,
      message: this.message,
      rating: this.rating,
    };
    if(this.sale_detail_selected.review){
      this.tiendaAuth.updateReview(data,this.sale_detail_selected.review.id).subscribe((resp:any) => {
        console.log(resp);
        this.toaster.success("LA RESEÑA SE EDITO CORRECTAMENTE");
        let INDEX = this.sale_details.findIndex((item:any) => item.id == this.sale_detail_selected.id);
        if(INDEX != -1){
          this.sale_details[INDEX].review = resp.review;
        }
      })
    }else{
      this.tiendaAuth.registerReview(data).subscribe((resp:any) => {
        console.log(resp);
        this.toaster.success("LA RESEÑA SE REGISTRO CORRECTAMENTE");
        let INDEX = this.sale_details.findIndex((item:any) => item.id == this.sale_detail_selected.id);
        if(INDEX != -1){
          this.sale_details[INDEX].review = resp.review;
        }
      })
    }
  }

  getNameCampaing(type:number){
    let Name = "";
    switch (type) {
      case 1:
        Name = "CAMPAÑA NORMAL"
        break;
      case 2:
        Name = "CAMPAÑA FLASH"
        break;
      case 3:
        Name = "CAMPAÑA BANNER"
        break;
    
      default:
        break;
    }

    return Name;
  }

  selectedSale(sale:any){
    this.sale_selected = sale;
  }

  updateUser(){
    if(this.password || this.new_password){
      if(this.password != this.new_password){
        this.toaster.warning("LAS CONTTRASEÑAS NO SON IGUALES");
        return;
      }
    }
    // let data = {
    //   name: this.name,
    //   surname: this.surname,
    //   email: this.email,
    //   phone: this.phone,
    //   profesion: this.profession,
    //   description: this.description,
    //   new_password: this.new_password,
    // };
    let formData = new FormData();
    if(this.file_imagen){
      formData.append("imagen",this.file_imagen);
    }
    formData.append("name",this.name);
    formData.append("surname",this.surname);
    formData.append("identificationNumber", this.identificationNumber);
    formData.append("email",this.email);
    formData.append("phone",this.phone);
    formData.append("profesion",this.profesion);
    formData.append("description",this.description);
    if(this.new_password){
      formData.append("new_password",this.new_password);
    }
    this.tiendaAuth.updateUser(formData).subscribe((resp:any) => {
      console.log(resp);
      this.toaster.success("LOS REGISTRO SE ACTUALIZARON CORRECTAMENTE");
    })
  }

  processFile($event:any){
    this.file_imagen = $event.target.files[0];
  }

  getCourseStatus(state: any): string {
    const numericState = Number(state);
    const statusMap: { [key: number]: string } = {
        1: 'En Proceso',
        2: 'Completado'
    };
    // Si el estado no es 1 o 2, por defecto mostramos 'En Proceso' para evitar el 'Desconocido'
    return statusMap[numericState] || 'En Proceso';
  }

  downloadCertificate(course: any) {
    // Asignamos el curso seleccionado y abrimos modal
    this.selectedCourse = course;
    this.showModal = true;
    console.log("Certificado para:", this.selectedCourse.course.title);
  }

closeModal() {
    this.showModal = false;
}

printCertificate() {
  const data = document.getElementById('printableCertificate');
  if (!data) return;

  document.body.style.cursor = 'wait';

  // Usamos (html2canvas as any) para saltar la restricción de "not callable"
  (html2canvas as any)(data, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff'
  }).then((canvas: any) => {
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('l', 'mm', 'a4');
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    
    const title = this.selectedCourse?.course?.title || 'Certificado';
    pdf.save(`Certificado_${title.replace(/\s+/g, '_')}.pdf`);
    
    document.body.style.cursor = 'default';
  }).catch((err: any) => {
    console.error("Error:", err);
    document.body.style.cursor = 'default';
  });
}
}
