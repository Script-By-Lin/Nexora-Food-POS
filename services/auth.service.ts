import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import supabase from './supabase';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'supersecretrefreshjwtkey';

export interface UserPayload {
  userId: number;
  email: string;
  role: string;
}

export class AuthService {
  private static generateAccessToken(user: UserPayload): string {
    return jwt.sign(
      { userId: user.userId, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
  }

  private static generateRefreshToken(user: UserPayload): string {
    return jwt.sign(
      { userId: user.userId, email: user.email, role: user.role },
      JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );
  }

  public static async ensureCatalogSeeded() {
    try {
      const { count } = await supabase
        .from('Product')
        .select('*', { count: 'exact', head: true });

      if (count === 0 || count === null) {
        console.log('No products found in Supabase. Seeding default catalog...');

        // Create Categories
        const categoriesToSeed = [
          { name: 'Chicken', description: 'Chicken dishes' },
          { name: 'Fish', description: 'Seafood dishes' },
          { name: 'Soup', description: 'Hot soups' },
          { name: 'Pork', description: 'Pork dishes' },
          { name: 'Fast Food', description: 'Quick bites' }
        ];

        const seededCategories = [];
        for (const cat of categoriesToSeed) {
          // Check if category exists
          const { data: existingCat } = await supabase.from('Category').select('*').eq('name', cat.name).maybeSingle();
          if (existingCat) {
            seededCategories.push(existingCat);
          } else {
            const { data: newCat, error } = await supabase.from('Category').insert(cat).select().single();
            if (newCat) seededCategories.push(newCat);
          }
        }

        const catChicken = seededCategories.find(c => c.name === 'Chicken');
        const catFish = seededCategories.find(c => c.name === 'Fish');
        const catSoup = seededCategories.find(c => c.name === 'Soup');
        const catPork = seededCategories.find(c => c.name === 'Pork');
        const catFastFood = seededCategories.find(c => c.name === 'Fast Food');

        if (!catChicken || !catFish || !catSoup || !catPork || !catFastFood) {
          throw new Error('Failed to seed categories successfully.');
        }

        // Create Products
        const productsToSeed = [
          { name: 'Chicken - Curry', price: 6000, categoryId: catChicken.id, description: 'Spicy gourmet chicken curry.', isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&auto=format&fit=crop&q=60' },
          { name: 'Fish - Curry', price: 6500, categoryId: catFish.id, description: 'Traditional homestyle fish curry.', isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500&auto=format&fit=crop&q=60' },
          { name: 'Soup - Veggie', price: 4000, categoryId: catSoup.id, description: 'Warm organic vegetable soup.', isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1547592165-e1d17fed6005?w=500&auto=format&fit=crop&q=60' },
          { name: 'Pork - Curry', price: 7000, categoryId: catPork.id, description: 'Tender pork belly simmered in curry spices.', isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=60' },
          { name: 'French Fries', price: 3000, categoryId: catFastFood.id, description: 'Crispy salted golden french fries.', isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60' },
          { name: 'Fried Chicken', price: 5500, categoryId: catFastFood.id, description: 'Crispy southern-style fried chicken.', isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1562967914-6c474026f02e?w=500&auto=format&fit=crop&q=60' },
        ];

        await supabase.from('Product').insert(productsToSeed);
        console.log('Seeded default catalog products successfully in Supabase.');
      }
    } catch (err) {
      console.error('Error seeding catalog:', err);
    }
  }

  public static async ensureAdminAccountExists() {
    const adminEmail = 'admin@food.co';
    const adminPassword = 'admin123';
    const staffEmail = 'staff@food.co';
    const staffPassword = 'staff123';

    try {
      // 1. Ensure Roles exist (run first to avoid key constraints)
      const rolesToSeed = ['ADMIN', 'CASHIER', 'KITCHEN_STAFF', 'CUSTOMER', 'STAFF', 'WAITER'];
      const rolesMap: { [name: string]: any } = {};
      for (const roleName of rolesToSeed) {
        let { data: role } = await supabase.from('Role').select('*').eq('name', roleName).maybeSingle();
        if (!role) {
          const { data: newRole } = await supabase.from('Role').insert({
            name: roleName,
            description: `${roleName.replace('_', ' ')} role`
          }).select().single();
          role = newRole;
        }
        rolesMap[roleName] = role;
      }

      // 2. Ensure Admin user exists
      const { data: existingAdmin } = await supabase
        .from('User')
        .select('*')
        .eq('email', adminEmail)
        .maybeSingle();

      if (!existingAdmin && rolesMap['ADMIN']) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await supabase
          .from('User')
          .insert({
            email: adminEmail,
            passwordHash: hashedPassword,
            name: 'System Admin',
            roleId: rolesMap['ADMIN'].id
          });
        console.log('Seeded default admin account admin@food.co successfully.');
      }

      // 3. Ensure Staff user exists
      const { data: existingStaff } = await supabase
        .from('User')
        .select('*')
        .eq('email', staffEmail)
        .maybeSingle();

      if (!existingStaff && rolesMap['STAFF']) {
        const hashedStaffPassword = await bcrypt.hash(staffPassword, 10);
        await supabase
          .from('User')
          .insert({
            email: staffEmail,
            passwordHash: hashedStaffPassword,
            name: 'Restaurant Staff',
            roleId: rolesMap['STAFF'].id
          });
        console.log('Seeded default staff account staff@food.co successfully.');
      }

      await AuthService.ensureCatalogSeeded();
    } catch (err) {
      console.error('Error in ensureAdminAccountExists:', err);
    }
  }

  static async register(data: { email: string; password: string; name: string; roleName: string }) {
    await AuthService.ensureAdminAccountExists();
    
    // Check unique email
    const { data: existingUser } = await supabase
      .from('User')
      .select('*')
      .eq('email', data.email)
      .maybeSingle();

    if (existingUser) {
      throw new Error('Email is already registered');
    }

    const { data: role } = await supabase
      .from('Role')
      .select('*')
      .eq('name', data.roleName.toUpperCase())
      .maybeSingle();

    if (!role) {
      throw new Error(`Role '${data.roleName}' does not exist`);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const { data: newUser, error: createErr } = await supabase
      .from('User')
      .insert({
        email: data.email,
        passwordHash: hashedPassword,
        name: data.name,
        roleId: role.id,
      })
      .select('*, role:Role(*)')
      .single();

    if (createErr) throw createErr;

    const { passwordHash, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }

  static async login(email: string, password: string) {
    await AuthService.ensureAdminAccountExists();
    
    const { data: user, error: fetchErr } = await supabase
      .from('User')
      .select('*, role:Role(*)')
      .eq('email', email)
      .maybeSingle();

    if (fetchErr || !user) {
      throw new Error('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    const userPayload: UserPayload = {
      userId: user.id,
      email: user.email,
      role: user.role.name,
    };

    const accessToken = this.generateAccessToken(userPayload);
    const refreshToken = this.generateRefreshToken(userPayload);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
      },
    };
  }

  static async refresh(token: string) {
    await AuthService.ensureAdminAccountExists();
    try {
      const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as UserPayload;

      const { data: user } = await supabase
        .from('User')
        .select('*, role:Role(*)')
        .eq('id', decoded.userId)
        .maybeSingle();

      if (!user) {
        throw new Error('User not found');
      }

      const userPayload: UserPayload = {
        userId: user.id,
        email: user.email,
        role: user.role.name,
      };

      const accessToken = this.generateAccessToken(userPayload);
      const refreshToken = this.generateRefreshToken(userPayload);

      return {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role.name,
        },
      };
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }
  }
}
