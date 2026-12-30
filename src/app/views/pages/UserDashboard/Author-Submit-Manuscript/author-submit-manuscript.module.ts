import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Routes, RouterModule } from '@angular/router';
import { UserAuthorSubmitComponent } from './author-submit-manuscript.component';
import { MaterialModule } from 'src/material.module';

const routes: Routes = [
  {
    path: '',
    component: UserAuthorSubmitComponent,
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes), MaterialModule],
})
export class UserAuthorSubmitModule {}

