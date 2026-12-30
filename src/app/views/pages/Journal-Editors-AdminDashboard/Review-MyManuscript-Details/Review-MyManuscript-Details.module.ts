import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Routes, RouterModule } from '@angular/router';
import { ReviewMyManuscriptDetailsComponent } from './Review-MyManuscript-Details.component';
import { MaterialModule } from 'src/material.module';

const routes: Routes = [
  {
    path: '',
    component: ReviewMyManuscriptDetailsComponent,
  }
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    MaterialModule,
  ],
})
export class ReviewMyManuscriptDetailsModule { }
