import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private initialUsers: User[] = [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: 'Admin' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'Editor' },
        { id: 3, name: 'Bob Johnson', email: 'bob@example.com', role: 'Viewer' }
    ];

    private usersSubject = new BehaviorSubject<User[]>(this.initialUsers);
    users$ = this.usersSubject.asObservable();

    constructor() { }

    getUsers(): Observable<User[]> {
        return this.users$;
    }

    addUser(user: User): void {
        const currentUsers = this.usersSubject.value;
        const newerUser = { ...user, id: (currentUsers.length ? Math.max(...currentUsers.map(u => u.id || 0)) : 0) + 1 };
        this.usersSubject.next([...currentUsers, newerUser]);
    }
}
